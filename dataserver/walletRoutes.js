import express from "express";
import {requireAuth} from "./authRoutes.js";

const router = express.Router();
const ALLOWED_TOP_UPS = [100, 500, 1000];

// GET logged users wallets and transactions
router.get("/", requireAuth, async (req, res) => {
    let connection;
    try{
        connection = await storage.connection;
        const userId = req.user.userId;
        const wallets = await connection.query(
            `SELECT wallet_id, available_balance, reserved_balance
            FROM wallets
            WHERE user_id = ?`,
            [userId]
        );
        if(wallets.length === 0){
            return res.status(404).json({
                error: "Wallet not found?"
            });
        }
        
        const wallet = wallets[0];
        const transactions = await connection.query(
            `SELECT
            wallet_transaction_id AS id,
            transaction_type AS type,
            amount,
            description,
            status,
            created_at AS createdAt
            FROM wallet_transactions
            WHERE wallet_id = ?
            ORDER BY created_at DESC, wallet_transaction_id DESC`,
            [wallet.wallet_id]
        );

const safeTransactions = transactions.map((transaction) => ({
    ...transaction,
    id: String(transaction.id),
    amount: Number(transaction.amount)
}));

res.json({
    availableBalance: Number(wallet.available_balance),
    reservedBalance: Number(wallet.reserved_balance),
    transactions: safeTransactions
});

    } catch(error){
        console.error("Wallet error:", error);
        res.status(500).json({
            error: "Could not get wallet!"
        });
    } finally{
        if(connection){
            await connection.end();
        }
    }
});

let storage;

//POST for credits
router.post("/top-up", requireAuth, async(req, res) => {
    const amount = Number(req.body?.amount);

    if(!ALLOWED_TOP_UPS.includes(amount)){
        return res.status(400).json({
            error: "Invalid credit amount!"
        });
    }

    let connection;
    let transactionStarted = false

    try{
        connection = await storage.connection;
        await connection.beginTransaction();
        transactionStarted = true;

        const wallets = await connection.query(
            `SELECT wallet_id, available_balance, reserved_balance
            FROM wallets
            WHERE user_id = ?
            FOR UPDATE`,
            [req.user.userId]
        );
        if(wallets.length === 0){
            await connection.rollback();
            transactionStarted = false;

            return res.status(404).json({
                error: "Wallet not found!"
            });
        }

        const wallet = wallets[0];
        const newAvailableBalance = Number(wallet.available_balance) + amount;
        const reservedBalance = Number(wallet.reserved_balance);

        // wallet balance upd
        await connection.query(
            `UPDATE wallets
            SET available_balance = ?
            WHERE wallet_id = ?`,
            [newAvailableBalance, wallet.wallet_id]
        );

        //transaction history adding
        await connection.query(
            `INSERT INTO wallet_transactions (
            wallet_id,
            transaction_type,
            amount,
            available_balance_after,
            reserved_balance_after,
            description,
            status
            ) VALUES (?, 'demo_top_up', ?, ?, ?, ?, 'Completed')`,
            [
                wallet.wallet_id,
                amount,
                newAvailableBalance,
                reservedBalance,
                "Credits added"
            ]
        );

        await connection.commit();
        transactionStarted = false;
        res.json({
            message: "Credits added successfully",
            availableBalance: newAvailableBalance,
            reservedBalance
        });
    } catch(error) {
        if(connection && transactionStarted){
            await connection.rollback();
        }
        console.error("Wallet top-up error:", error);
        res.status(500).json({
            error: "Could not add credits?"
        });
    } finally {
        if(connection) {
            await connection.end();
        }
    }
});
export default function createWalletRoutes(database) {
    storage = database;
    return router;
}