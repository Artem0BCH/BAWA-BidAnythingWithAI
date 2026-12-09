import express from "express";
import { requireAuth } from "./authRoutes.js";

const router = express.Router();
let storage;

class RouteError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Converts money to integer cents for less conflicts
function toCents(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new RouteError(400, "Please enter a valid bid amount!");
    }

    const cents = Math.round(amount * 100);

    if (Math.abs(amount * 100 - cents) > 0.000001) {
        throw new RouteError(400, "Bid amounts can have max two decimal places!");
    }

    if (cents > 9999999999) {
        throw new RouteError(400, "Bid amount is too large!");
    }

    return cents;
}

function money(cents) {
    return (cents / 100).toFixed(2);
}

// Convert BigInt values into JSON-compatible values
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

// Adds bidding history to your wallet history
async function updateWallet(
    connection,
    wallet,
    availableCents,
    reservedCents,
    transactionType,
    transactionAmountCents,
    description
) {
    const available = money(availableCents);
    const reserved = money(reservedCents);

    await connection.query(
        `UPDATE wallets
         SET available_balance = ?,
             reserved_balance = ?
         WHERE wallet_id = ?`,
        [available, reserved, wallet.wallet_id]
    );

    await connection.query(
        `INSERT INTO wallet_transactions (
            wallet_id,
            transaction_type,
            amount,
            available_balance_after,
            reserved_balance_after,
            description,
            status
        ) VALUES (?, ?, ?, ?, ?, ?, 'Completed')`,
        [
            wallet.wallet_id,
            transactionType,
            money(transactionAmountCents),
            available,
            reserved,
            description
        ]
    );

    // Update the wallet information in memory
    wallet.available_balance = available;
    wallet.reserved_balance = reserved;
}

// Get all active and upcoming auctions
router.get("/", async (req, res) => {
    let connection;

    try {
        connection = await storage.connection;

        const auctions = await connection.query(
            `SELECT
                a.auction_id,
                a.item_id,
                a.winner_id,
                a.starting_price,
                a.current_price,
                a.minimum_increment,
                a.reserve_price,
                a.compensate_for_downtime,
                DATE_FORMAT(a.start_time, '%Y-%m-%dT%H:%i:%s') AS start_time,
                DATE_FORMAT(a.end_time, '%Y-%m-%dT%H:%i:%s') AS end_time,
                a.status,
                i.seller_id,
                i.title,
                i.description,
                i.item_condition,
                i.brand,
                i.model,
                i.shipping_type,
                i.pickup_location,
                c.category_name,
                seller.username AS seller_username,
                (
                    SELECT image_url
                    FROM item_images
                    WHERE item_id = i.item_id
                    ORDER BY is_primary DESC, image_id ASC
                    LIMIT 1
                ) AS image_url,
                (
                    SELECT COUNT(*)
                    FROM bids
                    WHERE auction_id = a.auction_id
                ) AS bid_count
             FROM auctions a
             INNER JOIN items i ON i.item_id = a.item_id
             INNER JOIN categories c ON c.category_id = i.category_id
             INNER JOIN users seller ON seller.user_id = i.seller_id
             WHERE i.deleted_at IS NULL
             AND LOWER(a.status) IN ('active', 'scheduled')
             AND a.end_time > CURRENT_TIMESTAMP
             ORDER BY a.end_time ASC`,
            []
        );

        // Convert BigInt values before sending JSON to React
        res.json(serializeBigInts(auctions));

    } catch (error) {
        console.error("Auction list error:", error);

        res.status(500).json({
            error: "Failed to retrieve auctions"
        });

    } finally {
        if (connection) {
            await connection.end();
        }
    }
});


// Get one auction with all its information
router.get("/:auctionId", async (req, res) => {
    const auctionId = Number(req.params.auctionId);

    if (!Number.isSafeInteger(auctionId) || auctionId <= 0) {
        return res.status(400).json({
            error: "Invalid auction ID"
        });
    }

    let connection;

    try {
        connection = await storage.connection;

        const auctions = await connection.query(
            `SELECT
                a.auction_id,
                a.item_id,
                a.winner_id,
                a.starting_price,
                a.current_price,
                a.minimum_increment,
                a.reserve_price,
                a.compensate_for_downtime,
                DATE_FORMAT(a.start_time, '%Y-%m-%dT%H:%i:%s') AS start_time,
                DATE_FORMAT(a.end_time, '%Y-%m-%dT%H:%i:%s') AS end_time,
                a.status,
                i.seller_id,
                i.title,
                i.description,
                i.item_condition,
                i.brand,
                i.model,
                i.shipping_type,
                i.pickup_location,
                c.category_name,
                seller.username AS seller_username,
                (
                    SELECT COUNT(*)
                    FROM bids
                    WHERE auction_id = a.auction_id
                ) AS bid_count
             FROM auctions a
             INNER JOIN items i ON i.item_id = a.item_id
             INNER JOIN categories c ON c.category_id = i.category_id
             INNER JOIN users seller ON seller.user_id = i.seller_id
             WHERE a.auction_id = ?
             AND i.deleted_at IS NULL`,
            [auctionId]
        );

        if (auctions.length === 0) {
            return res.status(404).json({
                error: "Auction not found"
            });
        }

        const auction = auctions[0];

        // Get all product images
        const images = await connection.query(
            `SELECT
                image_id,
                image_url,
                is_primary
             FROM item_images
             WHERE item_id = ?
             ORDER BY is_primary DESC, image_id ASC`,
            [auction.item_id]
        );

        // Get the latest bids
        const bids = await connection.query(
            `SELECT
                b.bid_id,
                b.bid_amount,
                DATE_FORMAT(b.bid_time, '%Y-%m-%dT%H:%i:%s') AS bid_time,
                b.status,
                bidder.username
             FROM bids b
             INNER JOIN users bidder ON bidder.user_id = b.bidder_id
             WHERE b.auction_id = ?
             ORDER BY b.bid_time DESC, b.bid_id DESC
             LIMIT 50`,
            [auctionId]
        );

        // Convert BigInt values before sending JSON to React
        res.json(serializeBigInts({
            auction,
            images,
            bids
        }));

    } catch (error) {
        console.error("Auction detail error:", error);

        res.status(500).json({
            error: "Failed to retrieve auction details"
        });

    } finally {
        if (connection) {
            await connection.end();
        }
    }
});


// Place a bid on an auction
router.post("/:auctionId/bids", requireAuth, async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
        const auctionId = Number(req.params.auctionId);
        const bidderId = Number(req.user.userId);

        const bidCents = toCents(
            req.body?.amount ?? req.body?.bidAmount
        );

        if (!Number.isSafeInteger(auctionId) || auctionId <= 0) {
            throw new RouteError(400, "Invalid auction ID!");
        }

        connection = await storage.connection;

        if (!connection) {
            throw new Error("Database trouble");
        }

        await connection.beginTransaction();
        transactionStarted = true;

        // Lock the auction so two bids cannot pass the same price check
        const auctions = await connection.query(
            `SELECT
                a.auction_id,
                a.current_price,
                a.minimum_increment,
                a.status,
                a.start_time <= CURRENT_TIMESTAMP AS has_started,
                a.end_time > CURRENT_TIMESTAMP AS is_open,
                i.seller_id
             FROM auctions a
             INNER JOIN items i ON i.item_id = a.item_id
             WHERE a.auction_id = ?
             FOR UPDATE`,
            [auctionId]
        );

        if (auctions.length === 0) {
            throw new RouteError(404, "Auction not found!");
        }

        const auction = auctions[0];
        const auctionStatus = String(auction.status).toLowerCase();

        // Check whether the auction is open
        if (!["active", "scheduled"].includes(auctionStatus)) {
            throw new RouteError(409, "This auction is not active!");
        }

        if (Number(auction.has_started) !== 1) {
            throw new RouteError(409, "This auction has not started yet!");
        }

        if (Number(auction.is_open) !== 1) {
            throw new RouteError(409, "This auction has already ended!");
        }

        // Sellers cannot bid on their own products
        if (Number(auction.seller_id) === bidderId) {
            throw new RouteError(403, "You cannot bid on your own auction!");
        }

        // Calculate the minimum allowed bid
        const currentPriceCents = Math.round(
            Number(auction.current_price) * 100
        );

        const incrementCents = Math.round(
            Number(auction.minimum_increment) * 100
        );

        const minimumBidCents = currentPriceCents + incrementCents;

        if (bidCents < minimumBidCents) {
            throw new RouteError(
                400,
                `Bid must be at least ${money(minimumBidCents)} credits`
            );
        }

        // Get the current leading bid
        const leaders = await connection.query(
            `SELECT bid_id, bidder_id, bid_amount
             FROM bids
             WHERE auction_id = ?
             AND status = 'leading'
             ORDER BY bid_time DESC, bid_id DESC
             LIMIT 1
             FOR UPDATE`,
            [auctionId]
        );

        const previousLeader = leaders[0] || null;

        const previousLeaderId = previousLeader
            ? Number(previousLeader.bidder_id)
            : null;

        const previousBidCents = previousLeader
            ? Math.round(Number(previousLeader.bid_amount) * 100)
            : 0;

        // Lock both wallets in user ID order
        const userIds = [...new Set(
            previousLeader
                ? [bidderId, previousLeaderId]
                : [bidderId]
        )].sort((a, b) => a - b);

        const placeholders = userIds.map(() => "?").join(", ");

        const walletRows = await connection.query(
            `SELECT
                wallet_id,
                user_id,
                available_balance,
                reserved_balance
             FROM wallets
             WHERE user_id IN (${placeholders})
             ORDER BY user_id
             FOR UPDATE`,
            userIds
        );

        const wallets = new Map(
            walletRows.map(wallet => [
                Number(wallet.user_id),
                wallet
            ])
        );

        const bidderWallet = wallets.get(bidderId);

        if (!bidderWallet) {
            throw new RouteError(409, "Your wallet was not found");
        }

        const bidderAvailable = Math.round(
            Number(bidderWallet.available_balance) * 100
        );

        const bidderReserved = Math.round(
            Number(bidderWallet.reserved_balance) * 100
        );

        // Current highest bidder raises their own bid
        if (previousLeaderId === bidderId) {
            if (bidderReserved < previousBidCents) {
                throw new Error(
                    "The existing bid reservation does not match the wallet balance"
                );
            }

            const additionalReservation = bidCents - previousBidCents;

            if (bidderAvailable < additionalReservation) {
                throw new RouteError(
                    409,
                    "You DO NOT have enough available credits for this bid :3"
                );
            }

            await updateWallet(
                connection,
                bidderWallet,
                bidderAvailable - additionalReservation,
                bidderReserved + additionalReservation,
                "bid_increased",
                additionalReservation,
                `Additional credits reserved for auction ${auctionId}`
            );

        } else {
            // Different user becomes the highest bidder
            if (bidderAvailable < bidCents) {
                throw new RouteError(
                    409,
                    "You DO NOT have enough available credits for this bid :3"
                );
            }

            // Release the previous leading bidder's reservation
            if (previousLeader) {
                const previousWallet = wallets.get(previousLeaderId);

                if (!previousWallet) {
                    throw new Error("Previous bidder wallet was not found");
                }

                const previousAvailable = Math.round(
                    Number(previousWallet.available_balance) * 100
                );

                const previousReserved = Math.round(
                    Number(previousWallet.reserved_balance) * 100
                );

                if (previousReserved < previousBidCents) {
                    throw new Error(
                        "The previous bidder's reservation does not match the wallet balance"
                    );
                }

                await updateWallet(
                    connection,
                    previousWallet,
                    previousAvailable + previousBidCents,
                    previousReserved - previousBidCents,
                    "bid_released",
                    previousBidCents,
                    `Bid released after being outbid on auction ${auctionId}`
                );
            }

            // Reserve the new bidder's full bid amount
            await updateWallet(
                connection,
                bidderWallet,
                bidderAvailable - bidCents,
                bidderReserved + bidCents,
                "bid_reserved",
                bidCents,
                `Credits reserved for auction ${auctionId}`
            );
        }

        // Mark the previous leading bid as outbid
        if (previousLeader) {
            await connection.query(
                `UPDATE bids
                 SET status = 'outbid'
                 WHERE bid_id = ?`,
                [previousLeader.bid_id]
            );
        }

        // Count how many bids this user has placed
        const counts = await connection.query(
            `SELECT COUNT(*) AS bid_count
             FROM bids
             WHERE auction_id = ?
             AND bidder_id = ?`,
            [auctionId, bidderId]
        );

        const bidCount = Number(counts[0].bid_count) + 1;

        // Save the new leading bid
        const bidResult = await connection.query(
            `INSERT INTO bids (
                auction_id,
                bidder_id,
                bid_amount,
                amount_of_bids,
                status
            ) VALUES (?, ?, ?, ?, 'leading')`,
            [
                auctionId,
                bidderId,
                money(bidCents),
                bidCount
            ]
        );

        // Get the total number of bids on this auction
        const totalCounts = await connection.query(
            `SELECT COUNT(*) AS bid_count
             FROM bids
             WHERE auction_id = ?`,
            [auctionId]
        );

        const totalBidCount = Number(totalCounts[0].bid_count);

        // Update the auction price and leading bidder
        await connection.query(
            `UPDATE auctions
             SET current_price = ?,
                 winner_id = ?,
                 status = 'active'
             WHERE auction_id = ?`,
            [
                money(bidCents),
                bidderId,
                auctionId
            ]
        );

        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            message: "Bid placed successfully.",
            auctionId: String(auctionId),
            bidId: String(bidResult.insertId),
            bidAmount: Number(money(bidCents)),
            currentPrice: Number(money(bidCents)),
            bidStatus: "leading",
            bidCount: totalBidCount,
            winnerId: bidderId,
            availableBalance: Number(bidderWallet.available_balance),
            reservedBalance: Number(bidderWallet.reserved_balance)
        });

    } catch (error) {
        if (connection && transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error("Bid rollback error:", rollbackError);
            }
        }

        if (error instanceof RouteError) {
            return res.status(error.status).json({
                error: error.message
            });
        }

        console.error("Bid placement error:", error);

        return res.status(500).json({
            error: "Could not place your bid"
        });

    } finally {
        if (connection) {
            await connection.end();
        }
    }
});

export default function createAuctionRoutes(database) {
    storage = database;
    return router;
}
