import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
import { requireAuth } from "./authRoutes.js";

const router = express.Router();
let storage;

const uploadDirectory = fileURLToPath(
    new URL("./public/uploads/", import.meta.url)
);
fs.mkdirSync(uploadDirectory, { recursive: true });

// image storage
const storageConfig = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },
    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
    }
});

// image files only
const upload = multer({
    storage: storageConfig,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];
        if (!allowedTypes.includes(file.mimetype)) {
            return callback(new Error("image format not supported"));
        }
        callback(null, true);
    }
});

// new listings
router.post("/", requireAuth, (req, res, next) => {
    upload.array("images", 10)(req, res, (error) => {
        if (error) {
            return res.status(400).json({error: error.message});
        }
        next();
    });
}, async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const {
            title,
            description,
            category,
            condition,
            startingPrice,
            minimumIncrement,
            reservePrice,
            startTime,
            endTime,
            shippingType,
            pickupLocation,
            compensateForDowntime
        } = req.body;

        // validation
        if (
            !title ||
            !description ||
            !category ||
            !condition ||
            !startingPrice ||
            !minimumIncrement ||
            !startTime ||
            !endTime
        ) {
            return res.status(400).json({
                error: "Please fill all required fields THANKS!"
            });
        }

        const start = Number(startingPrice);
        const increment = Number(minimumIncrement);
        const reserve = reservePrice === "" || reservePrice === undefined ? 0 : Number(reservePrice);
        const startDate = new Date(startTime);
        const endDate = new Date(endTime);

        if (
            !Number.isFinite(start) ||
            !Number.isFinite(increment) ||
            !Number.isFinite(reserve) ||
            start < 0 ||
            increment <= 0 ||
            reserve < 0 ||
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime()) ||
            endDate <= startDate
        ) {
            return res.status(400).json({
                error: "Invalid auction settings"
            });
        }

        // Temporary seller id (user 1 exists in the test data)
        const sellerId = req.user.userId;
        connection = await storage.connection;
        await connection.beginTransaction();
        transactionStarted = true;

        // Category id finder
        const categories = await connection.query(
            "SELECT category_id FROM categories WHERE category_name = ?",
            [category]
        );
        if (categories.length === 0) {
            throw new Error("Category does not exist");
        }
        const categoryId = categories[0].category_id;

        // Insert item
        const itemResult = await connection.query(
            `INSERT INTO items (
                seller_id,
                category_id,
                title,
                description,
                item_condition,
                brand,
                model,
                shipping_type,
                pickup_location
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                sellerId,
                categoryId,
                title,
                description,
                condition,
                req.body.brand || "Unknown",
                req.body.model || "Unknown",
                shippingType || "Pick Up",
                pickupLocation || null
            ]
        );
        const itemId = Number(itemResult.insertId);

        // Insert images (first image is the primary one)
        const images = req.files || [];
        for (let i = 0; i < images.length; i++) {
            const imageUrl = `/uploads/${images[i].filename}`;
            await connection.query(
                `INSERT INTO item_images (
                    item_id,
                    image_url,
                    is_primary
                ) VALUES (?, ?, ?)`,
                [itemId, imageUrl, i === 0 ? 1 : 0]
            );
        }

        // Create auction
        const auctionStatus = startDate > new Date()
            ? "scheduled"
            : "active";

        const auctionResult = await connection.query(
            `INSERT INTO auctions (
                item_id,
                winner_id,
                starting_price,
                current_price,
                minimum_increment,
                reserve_price,
                start_time,
                end_time,
                status,
                compensate_for_downtime
            ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                itemId,
                start,
                start,
                increment,
                reserve,
                startTime.replace("T", " "),
                endTime.replace("T", " "),
                auctionStatus,
                compensateForDowntime === "true" ? 1 : 0
            ]
        );

        await connection.commit();
        transactionStarted = false;

        res.status(201).json({
            message: "Listing created successfully",
            itemId,
            auctionId: Number(auctionResult.insertId)
        });
    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }
        console.error("Listing creation error:", error);
        res.status(500).json({
            error: error.message || "Failed to create listing"
        });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
});

export default function createUploadRoutes(database) {
    storage = database;
    return router;
}