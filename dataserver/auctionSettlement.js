// Auction settlement (handles completed auctions)

// converts money into integer cents
function toCents(value) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount < 0) {
        throw new Error("Invalid auction amount");
    }

    const cents = Math.round(amount * 100);

    if (
        !Number.isSafeInteger(cents) ||
        Math.abs(amount * 100 - cents) > 0.000001
    ) {
        throw new Error("Invalid auction amount");
    }

    return cents;
}

// converts cents back into money
function money(cents) {
    return (cents / 100).toFixed(2);
}

// updates a wallet and records the transaction
async function updateWallet(
    connection,
    wallet,
    availableCents,
    reservedCents,
    transactionType,
    transactionAmountCents,
    description,
) {
    const available = money(availableCents);
    const reserved = money(reservedCents);

    await connection.query(
        `UPDATE wallets
         SET available_balance = ?,
             reserved_balance = ?
         WHERE wallet_id = ?`,
        [available, reserved, wallet.wallet_id],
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
            description,
        ],
    );

    // updates the wallet information in memory
    wallet.available_balance = available;
    wallet.reserved_balance = reserved;
}

// settles one expired auction inside a database transaction
async function settleAuction(connection, auctionId) {
    let transactionStarted = false;

    try {
        await connection.beginTransaction();
        transactionStarted = true;

        // locks the auction so it cannot be settled twice
        const auctions = await connection.query(
            `SELECT
                a.auction_id,
                a.reserve_price,
                a.status,
                a.end_time <= CURRENT_TIMESTAMP AS has_ended,
                i.seller_id
             FROM auctions a
             INNER JOIN items i ON i.item_id = a.item_id
             WHERE a.auction_id = ?
             FOR UPDATE`,
            [auctionId],
        );

        if (
            auctions.length === 0 ||
            Number(auctions[0].has_ended) !== 1 ||
            !["active", "scheduled"].includes(
                String(auctions[0].status).trim().toLowerCase(),
            )
        ) {
            await connection.rollback();
            transactionStarted = false;
            return;
        }

        const auction = auctions[0];
        const sellerId = Number(auction.seller_id);
        const reserveCents = toCents(auction.reserve_price);
        const currentAuctionId = Number(auction.auction_id);

        // checks whether this auction has already been paid
        const existingTransactions = await connection.query(
            `SELECT buyer_id
             FROM transactions
             WHERE auction_id = ?
             AND LOWER(TRIM(payment_status)) IN ('successful', 'paid', 'completed')
             LIMIT 1
             FOR UPDATE`,
            [currentAuctionId],
        );

        if (existingTransactions.length > 0) {
            // prevents the seller from receiving the same payment twice
            await connection.query(
                `UPDATE auctions
                 SET status = 'ended',
                     winner_id = ?
                 WHERE auction_id = ?`,
                [existingTransactions[0].buyer_id, currentAuctionId],
            );

            await connection.commit();
            transactionStarted = false;
            return;
        }

        // gets the highest bidder
        const leaders = await connection.query(
            `SELECT
                bid_id,
                bidder_id,
                bid_amount
             FROM bids
             WHERE auction_id = ?
             AND status = 'leading'
             ORDER BY bid_time DESC, bid_id DESC
             LIMIT 1
             FOR UPDATE`,
            [currentAuctionId],
        );

        // ends auctions without bids
        if (leaders.length === 0) {
            await connection.query(
                `UPDATE auctions
                 SET status = 'ended',
                     winner_id = NULL
                 WHERE auction_id = ?`,
                [currentAuctionId],
            );

            await connection.commit();
            transactionStarted = false;
            return;
        }

        const leadingBid = leaders[0];
        const buyerId = Number(leadingBid.bidder_id);
        const bidCents = toCents(leadingBid.bid_amount);

        if (
            !Number.isSafeInteger(sellerId) ||
            sellerId <= 0 ||
            !Number.isSafeInteger(buyerId) ||
            buyerId <= 0 ||
            buyerId === sellerId ||
            bidCents <= 0
        ) {
            throw new Error("Invalid auction settlement information");
        }

        // checks whether the reserve price was reached
        if (bidCents >= reserveCents) {
            // locks both wallets in user ID order
            const userIds = [buyerId, sellerId].sort((a, b) => a - b);

            const walletRows = await connection.query(
                `SELECT
                    wallet_id,
                    user_id,
                    available_balance,
                    reserved_balance
                 FROM wallets
                 WHERE user_id IN (?, ?)
                 ORDER BY user_id
                 FOR UPDATE`,
                userIds,
            );

            const wallets = new Map(
                walletRows.map((wallet) => [Number(wallet.user_id), wallet]),
            );

            const buyerWallet = wallets.get(buyerId);
            const sellerWallet = wallets.get(sellerId);

            if (!buyerWallet || !sellerWallet) {
                throw new Error("Buyer or seller wallet was not found");
            }

            const buyerAvailable = toCents(buyerWallet.available_balance);
            const buyerReserved = toCents(buyerWallet.reserved_balance);
            const sellerAvailable = toCents(sellerWallet.available_balance);
            const sellerReserved = toCents(sellerWallet.reserved_balance);

            if (buyerReserved < bidCents) {
                throw new Error(
                    "The winning bid reservation does not match the buyer's wallet",
                );
            }

            // removes the winning bid from the buyer's reserved balance
            await updateWallet(
                connection,
                buyerWallet,
                buyerAvailable,
                buyerReserved - bidCents,
                "auction_purchase",
                bidCents,
                `Payment for auction ${currentAuctionId}`,
            );

            // transfers the winning bid to the seller
            await updateWallet(
                connection,
                sellerWallet,
                sellerAvailable + bidCents,
                sellerReserved,
                "auction_sale",
                bidCents,
                `Sale proceeds from auction ${currentAuctionId}`,
            );

            // creates the completed transaction
            await connection.query(
                `INSERT INTO transactions (
                    auction_id,
                    buyer_id,
                    seller_id,
                    amount,
                    payment_status,
                    paid_at
                ) VALUES (?, ?, ?, ?, 'Successful', CURRENT_TIMESTAMP)`,
                [currentAuctionId, buyerId, sellerId, money(bidCents)],
            );

            // marks the winning bid
            await connection.query(
                `UPDATE bids
                 SET status = 'won'
                 WHERE bid_id = ?`,
                [leadingBid.bid_id],
            );

            // marks the auction as ended
            await connection.query(
                `UPDATE auctions
                 SET status = 'ended',
                     winner_id = ?
                 WHERE auction_id = ?`,
                [buyerId, currentAuctionId],
            );
        } else {
            // reserve price was not reached, so credits are returned
            const buyerWallets = await connection.query(
                `SELECT
                    wallet_id,
                    user_id,
                    available_balance,
                    reserved_balance
                 FROM wallets
                 WHERE user_id = ?
                 FOR UPDATE`,
                [buyerId],
            );

            if (buyerWallets.length === 0) {
                throw new Error("Buyer wallet was not found");
            }

            const buyerWallet = buyerWallets[0];
            const buyerAvailable = toCents(buyerWallet.available_balance);
            const buyerReserved = toCents(buyerWallet.reserved_balance);

            if (buyerReserved < bidCents) {
                throw new Error(
                    "The winning bid reservation does not match the buyer's wallet",
                );
            }

            await updateWallet(
                connection,
                buyerWallet,
                buyerAvailable + bidCents,
                buyerReserved - bidCents,
                "bid_released",
                bidCents,
                `Bid released because reserve price was not met on auction ${currentAuctionId}`,
            );

            await connection.query(
                `UPDATE bids
                 SET status = 'reserve_not_met'
                 WHERE bid_id = ?`,
                [leadingBid.bid_id],
            );

            await connection.query(
                `UPDATE auctions
                 SET status = 'ended',
                     winner_id = NULL
                 WHERE auction_id = ?`,
                [currentAuctionId],
            );
        }

        await connection.commit();
        transactionStarted = false;
    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch (rollbackError) {
                console.error(
                    "Auction settlement rollback error:",
                    rollbackError,
                );
            }
        }

        throw error;
    }
}

// processes all auctions that have expired
export async function settleExpiredAuctions(database) {
    let connection;

    try {
        connection = await database.connection;

        if (!connection) {
            throw new Error("Could not connect to database");
        }

        // gets auctions that have reached their end time
        const expiredAuctions = await connection.query(
            `SELECT auction_id
             FROM auctions
             WHERE end_time <= CURRENT_TIMESTAMP
             AND LOWER(TRIM(status)) IN ('active', 'scheduled')
             ORDER BY end_time, auction_id`,
            [],
        );

        for (const auction of expiredAuctions) {
            try {
                await settleAuction(connection, auction.auction_id);
            } catch (error) {
                console.error(
                    `Failed to settle auction ${auction.auction_id}:`,
                    error,
                );
            }
        }
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

let settlementTimer = null;
let settlementRunning = false;

// starts automatic auction settlement
export function startAuctionSettlement(database) {
    if (settlementTimer) {
        return settlementTimer;
    }

    // prevents settlement runs from overlapping
    async function runSettlement() {
        if (settlementRunning) return;

        settlementRunning = true;

        try {
            await settleExpiredAuctions(database);
        } catch (error) {
            console.error("Auction settlement error:", error);
        } finally {
            settlementRunning = false;
        }
    }

    // checks expired auctions when the dataserver starts
    runSettlement();

    // checks for expired auctions every 30 seconds
    settlementTimer = setInterval(runSettlement, 30000);
    settlementTimer.unref();

    return settlementTimer;
}
