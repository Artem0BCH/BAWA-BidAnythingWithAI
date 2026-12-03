import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";

const router = express.Router();
const revokedTokens = new Set();
let storage;
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-me"; //???

//??
export function requireAuth(req, res, next){
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if(!token){
        return res.status(401).json({error: "Please log in"});
    }
    try{
        req.user = jwt.verify(token, JWT_SECRET); // userId, username
        if(revokedTokens.has(req.user.jti)){
            return res.status(401).json({error: "You are logged out"});
        }
        next();
    } catch {
        res.status(401).json({error: "Session expired, please log in again" });
    }
}

// Acc creation
router.post("/register", async(req, res) => {
    const{ username, email, password } = req.body;
    if(!username || !email || !password) {
        return res.status(400).json({error: "Username, email and password are required!"});
    }
    if(username.length > 20 || email.length > 50){
        return res.status(400).json({error: "Username max length is 20 and email max 50!"});
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({error: "Invalid email address!"});
    }
    if(password.length < 8){
        return res.status(400).json({error: "Password must be at least 8 characters!"});
    }

    try{
        const passwordHash = await bcrypt.hash(password, 10);
        const result = await storage.runQuery(
            `INSERT INTO users (username, email, password_hash, account_status)
            VALUES (?, ?, ?, 'Active')`,
            [username, email, passwordHash]
        );
        res.status(201).json({
            message: "Account created",
            userId: result.queryResult.addedNum
        });
    } catch (error) {
        if(error.msg && error.msg.includes("Duplicate entry")){
            return res.status(409).json({error: "Username or email already in use!"});
        }
        console.error("Redister error:", error);
        res.status(500).json({error: "Failed to create account!"});
    }
});

// Log in
router.post("/login", async(req, res) => {
    const{ email, password } = req.body;
    if(!email || !password) {
        return res.status(400).json({error: "Email and password are required"});
    }
    try{
        const result = await storage.runQuery(
            "SELECT user_id, username, password_hash, account_status FROM users WHERE email = ?",
            [email]
        );
        const user = result.queryResult[0];
        const valid = user && await bcrypt.compare(password, user.password_hash);
        if(!valid){
            return res.status(401).json({error: "Wrong email or password"});
        }
        if(user.account_status !== "Active"){
            return res.status(403).json({error: "Account not active"});
        }

        const token = jwt.sign(
            {userId: Number(user.user_id), username: user.username},
            JWT_SECRET, {expiresIn: "2h", jwtid: randomUUID()});
    } catch (error){
        console.error("Login error:", error);
        res.status(500).json({error: "Login failed"});
    }
});

// log out
router.post("/logout", requireAuth, (req, res) => {
    revokedTokens.add(req.user.jti);
    res.json({message: "Logged out!"});
});

export default function createAuthRoutes(database){
    storage = database;
    return router;
}