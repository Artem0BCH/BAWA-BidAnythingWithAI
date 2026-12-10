import express from "express";
import cors from "cors";
import {fileURLToPath} from "url";
/* js imports */
import Database from "./database.js";
import formsql from "./formsql.js";
import createAuthRoutes, {requireAuth} from "./authRoutes.js";
import createWalletRoutes from "./walletRoutes.js";
import createUploadRoutes from "./uploadRoutes.js";
import createAuctionRoutes from "./auctionRoutes.js";
import createInventoryRoutes from "./inventoryRoutes.js";
import {startAuctionSettlement} from "./auctionSettlement.js";
import createChatRoutes from "./chatRoutes.js";
/* sql import */
import connectioninfo from "./connectioninfo.json" with { type: "json" };
import config from "./config.json" with { type: "json" };
import sql from "./sql.json" with { type: "json" };

const { port, host } = config;

// const sentences = formSql(sql);

const storage = new Database(connectioninfo);
const RESOURCE = "BAWAdb";
const app = express();
// check if the logged-in user is the admin
function requireAdmin(req, res, next) {
    if (Number(req.user.userId) !== 1) {
        return res.status(403).json({
            error: "Admin access required"
        });
    }
    next();
}
app.use(cors());
app.use(express.json());
const publicDirectory = fileURLToPath(new URL("./public/", import.meta.url));
app.use(express.static(publicDirectory));
const uploadsDirectory = fileURLToPath(new URL("./public/uploads/", import.meta.url));
app.use("/BAWAdb/uploads", express.static(uploadsDirectory));
app.use("/BAWAdb/listings", createUploadRoutes(storage));
app.use("/BAWAdb/auth", createAuthRoutes(storage));
app.use("/BAWAdb/wallet", createWalletRoutes(storage));
app.use("/BAWAdb/auctions", createAuctionRoutes(storage));
app.use("/BAWAdb/inventory", createInventoryRoutes(storage));
app.use("/BAWAdb/chat", createChatRoutes(storage));

//get all users
app.get(`/${RESOURCE}/users`, requireAuth, requireAdmin, async (req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT user_id, username, email, created_at, account_status FROM users",
            []
        );
        res.json(result.queryResult);
    } catch(error) {
        console.error("Database error:", error);

        res.status(500).json({
            error: "Failed to retrieve users"
        });
    }
});

// Get all categories
app.get(`/${RESOURCE}/categories`, async (req, res) => {
    try {
        const result = await storage.runQuery(
            "SELECT * FROM categories",
            []
        );
        res.json(result.queryResult);
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve categories"
        });
    }
});

// Get all user profiles
app.get(`/${RESOURCE}/user_profiles`, async (req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM user_profiles",
            []
        );
        res.json(result.queryResult);
    } catch (error) {
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve categories"
        });
    }
});

// Get all items
app.get(`/${RESOURCE}/items`, async(req, res) =>{
    try{
        const result = await storage.runQuery(
            "SELECT * FROM items",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve items"
        });
    }
});

// Get all item images
app.get(`/${RESOURCE}/item_images`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM item_images",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to rerieve item_images"
        });
    }
});

// Get all bids
app.get(`/${RESOURCE}/bids`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM bids",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error:"Failed to retrieve bids"
        });
    }
});

// Get all watchlist entries
app.get(`/${RESOURCE}/watchlist`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM watchlist",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve watchlist"
        });
    }
});

// Get all ai configuration
app.get(`/${RESOURCE}/ai_configuration`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM ai_configuration",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve ai_configuration"
        });
    }
});

// Get all ai_conversations
app.get(`/${RESOURCE}/ai_conversations`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM ai_conversations",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve ai_conversations"
        });
    }
});

// Get all ai_messages
app.get(`/${RESOURCE}/ai_messages`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM ai_messages",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error:", error);
        res.status(500).json({
            error: "Failed to retrieve ai_messages"
        });
    }
});

// Get all notifications
app.get(`/${RESOURCE}/notifications`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM notifications",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error", error);
        res.status(500).json({
            error: "Failed to retrieve notifications"
        });
    }
});

// Get all transactions
app.get(`/${RESOURCE}/transactions`, async(req, res) => {
    try{
        const result = await storage.runQuery(
            "SELECT * FROM transactions",
            []
        );
        res.json(result.queryResult);
    } catch(error){
        console.error("Database error", error);
        res.status(500).json({
            error: "Failed to retrieve transactions"
        });
    }
});

app.listen(port, host, () => {
    startAuctionSettlement(storage);
    console.log(`${host}:${port} hosting...`);
});