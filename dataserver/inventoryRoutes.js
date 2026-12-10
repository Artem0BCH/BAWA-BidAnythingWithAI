import express from "express";
import { requireAuth } from "./authRoutes.js";

const router = express.Router();
let storage;

// converts bigint into json compitable
function serializeBigInts(value) {
    if (typeof value === "bigint") {
        return Number.isSafeInteger(Number(value))
            ? Number(value)
            : value.toString();
    }

    if (Array.isArray(value)) {
        return value.map(serializeBigInts);
    }
    if (value && typeof value === "object" && !(value instanceof Date)) {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                serializeBigInts(item)
            ])
        );
    }
    return value;
}

// GET inventory
// retrieves items that were won by the logged user
router.get("/", requireAuth, async (req, res) => {
    let connection;
    try {
        connection = await storage.connection;

        if (!connection) {
            throw new Error("Could not connect to database");
        }

        const userId = req.user.userId;
        const inventory = await connection.query(
            `SELECT
                t.transaction_id,
                t.auction_id,
                t.amount AS purchase_price,
                t.payment_status,
                DATE_FORMAT(COALESCE(t.paid_at, t.created_at), '%Y-%m-%dT%H:%i:%s') AS purchased_at,
                i.item_id,
                i.title,
                i.description,
                i.item_condition,
                i.brand,
                i.model,
                i.shipping_type,
                i.pickup_location,
                seller.username AS seller_username,
                (
                    SELECT image_url
                    FROM item_images
                    WHERE item_id = i.item_id
                    ORDER BY is_primary DESC, image_id ASC
                    LIMIT 1
                ) AS image_url

            FROM transactions t

            INNER JOIN auctions a
                ON a.auction_id = t.auction_id

            INNER JOIN items i
                ON i.item_id = a.item_id

            INNER JOIN users seller
                ON seller.user_id = t.seller_id

            WHERE t.buyer_id = ?
            AND LOWER(t.payment_status)
                IN ('successful', 'paid', 'completed')

            ORDER BY
                COALESCE(t.paid_at, t.created_at) DESC,
                t.transaction_id DESC`,
            [userId]
        );

        res.json(
            serializeBigInts(
                inventory.map(item => ({
                    ...item,
                    purchase_price: Number(item.purchase_price)
                }))
            )
        );
    } catch (error) {
        console.error("Inventory error:", error);

        res.status(500).json({
            error: "Could not retrieve your inventory?"
        });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
});

export default function createInventoryRoutes(database) {
    storage = database;
    return router;
}
