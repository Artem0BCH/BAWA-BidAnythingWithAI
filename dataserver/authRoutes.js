import dotenv from "dotenv";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";

//loads env file
dotenv.config({ path: fileURLToPath(new URL("./.env", import.meta.url)) });

const router = express.Router();
const revokedTokens = new Set();
let storage;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from dataserver/.env");
}
function createPublicUser(user) {
    return {
        userId: Number(user.user_id),
        username: user.username,
        email: user.email,
        profilePicture: user.profile_picture || null,
    };
}

// JWT token creatopn
function createToken(user) {
    return jwt.sign(
        {
            userId: user.userId,
            username: user.username,
        },
        JWT_SECRET,
        {
            expiresIn: "2h",
            jwtid: randomUUID(),
        },
    );
}

// checks if user is logged or no
export function requireAuth(req, res, next) {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;
    if (!token) {
        return res.status(401).json({
            error: "Please log in!",
        });
    }
    try {
        const user = jwt.verify(token, JWT_SECRET);
        if (revokedTokens.has(user.jti)) {
            return res.status(401).json({
                error: "You are logged out!",
            });
        }

        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({
            error: "Session expired! Please log in",
        });
    }
}

// account creation
router.post("/register", async (req, res) => {
    const body = req.body || {};
    const username =
        typeof body.username === "string" ? body.username.trim() : "";
    const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    // validates registration info
    if (!username || !email || !password) {
        return res.status(400).json({
            error: "Username, email and password required",
        });
    }

    if (username.length > 20 || email.length > 50) {
        return res.status(400).json({
            error: "Username must be max 20 characters and email max 50",
        });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({
            error: "Please enter valid email address",
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            error: "Password must be at least 8 characters",
        });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            error: "Password too long",
        });
    }
    let connection;
    let transactionStarted = false;

    try {
        const passwordHash = await bcrypt.hash(password, 10);
        connection = await storage.connection;
        await connection.beginTransaction();
        transactionStarted = true;

        // user creation
        const userResult = await connection.query(
            `INSERT INTO users (
                username,
                email,
                password_hash,
                account_status
            ) VALUES (?, ?, ?, 'Active')`,
            [username, email, passwordHash],
        );
        const userId = Number(userResult.insertId);

        // empty profile for the new user
        await connection.query(
            `INSERT INTO user_profiles (
                user_id,
                first_name,
                last_name,
                phone_number,
                profile_picture,
                address,
                city,
                postal_code,
                country
            ) VALUES (?, '', '', '', ?, '', '', '', '')`,
            [userId, "/default-profile.svg"],
        );


// wallet for the new user
const initialBalance = 1000;
const walletResult = await connection.query(
    `INSERT INTO wallets (
        user_id,
        available_balance,
        reserved_balance
    ) VALUES (?, ?, ?)`,
    [userId, initialBalance, 0]
);

const walletId = Number(walletResult.insertId);

// Add wallet transaction
await connection.query(
    `INSERT INTO wallet_transactions (
        wallet_id,
        transaction_type,
        amount,
        available_balance_after,
        reserved_balance_after,
        description,
        status
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
        walletId,
        "initial_credit",
        initialBalance,
        initialBalance,
        0,
        "Initial BAWA demo credits",
        "Completed"
    ]
);

const userResultData = await connection.query(
            `SELECT
                users.user_id,
                users.username,
                users.email,
                user_profiles.profile_picture
            FROM users
            LEFT JOIN user_profiles
                ON users.user_id = user_profiles.user_id
            WHERE users.user_id = ?`,
            [userId],
        );

        await connection.commit();
        transactionStarted = false;
        const user = createPublicUser(userResultData[0]);
        const token = createToken(user);

        res.status(201).json({
            message: "Account created successfully",
            token,
            user,
        });
    } catch (error) {
        if (connection && transactionStarted) {
            await connection.rollback();
        }

        // check for duplicates
        if (
            error.code === "ER_DUP_ENTRY" ||
            String(error.message).includes("Duplicate entry")
        ) {
            return res.status(409).json({
                error: "Username or email are already used",
            });
        }
        console.error("Registration error:", error);
        res.status(500).json({
            error: "Failed to create account",
        });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
});

// log in
router.post("/login", async (req, res) => {
    const body = req.body || {};
    const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password) {
        return res.status(400).json({
            error: "Email and password are required",
        });
    }

    try {
        const result = await storage.runQuery(
            `SELECT
                users.user_id,
                users.username,
                users.email,
                users.password_hash,
                users.account_status,
                user_profiles.profile_picture
            FROM users
            LEFT JOIN user_profiles
                ON users.user_id = user_profiles.user_id
            WHERE users.email = ?`,
            [email],
        );

        // password verif
        const userRecord = result.queryResult[0];

        if (!userRecord) {
            return res.status(401).json({
                error: "Incorrect email or password",
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            userRecord.password_hash,
        );

        if (!passwordMatches) {
            return res.status(401).json({
                error: "Incorrect email or password",
            });
        }
        if (userRecord.account_status !== "Active") {
            return res.status(403).json({
                error: "Your account is not active",
            });
        }
        const user = createPublicUser(userRecord);
        const token = createToken(user);

        // returns token to react
        res.json({
            message: "Login successful",
            token,
            user,
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({
            error: "Login failed",
        });
    }
});

// current user check
router.get("/me", requireAuth, async (req, res) => {
    try {
        const result = await storage.runQuery(
            `SELECT
                users.user_id,
                users.username,
                users.email,
                users.account_status,
                user_profiles.profile_picture
            FROM users
            LEFT JOIN user_profiles
                ON users.user_id = user_profiles.user_id
            WHERE users.user_id = ?`,
            [req.user.userId],
        );

        const userRecord = result.queryResult[0];
        if (!userRecord || userRecord.account_status !== "Active") {
            return res.status(401).json({
                error: "Your account is unavailable",
            });
        }
        res.json({ user: createPublicUser(userRecord) });
    } catch (error) {
        console.error("Session check error:", error);
        res.status(500).json({
            error: "Could not verify your session",
        });
    }
});

// log out
router.post("/logout", requireAuth, (req, res) => {
    revokedTokens.add(req.user.jti);
    res.json({
        message: "Logged out successfully",
    });
});

// Export auth routes
export default function createAuthRoutes(database) {
    storage = database;
    return router;
}
