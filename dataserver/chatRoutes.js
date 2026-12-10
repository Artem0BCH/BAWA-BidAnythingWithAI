import express from "express";
import { requireAuth } from "./authRoutes.js";

const router = express.Router();
let storage;
const ALLOWED_PAYMENT_STATUSES = [
    "successful",
    "paid",
    "completed"
];

const MAX_MESSAGE_LENGTH = 5000;
const DEFAULT_MESSAGE_LIMIT = 100;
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

function validId(value) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function isPaid(status) {
    return ALLOWED_PAYMENT_STATUSES.includes(
        String(status).toLowerCase()
    );
}

// GET / retrieves the logged user conversations
router.get("/", requireAuth, async (req, res) => {
    let connection;
    try {
        const userId = Number(req.user.userId);
        connection = await storage.connection;
        const conversations = await connection.query(
            `SELECT
                c.conversation_id,
                c.transaction_id,
                t.auction_id,
                i.item_id,
                i.title AS item_title,
                t.amount AS purchase_price,

                other_user.user_id AS other_user_id,
                other_user.username AS other_username,
                other_profile.profile_picture AS other_profile_picture,

                (
                    SELECT m.message_text
                    FROM order_messages m
                    WHERE m.conversation_id = c.conversation_id
                    ORDER BY m.sent_at DESC, m.message_id DESC
                    LIMIT 1
                ) AS last_message,

                (
                    SELECT DATE_FORMAT(
                        m.sent_at,
                        '%Y-%m-%dT%H:%i:%s'
                    )
                    FROM order_messages m
                    WHERE m.conversation_id = c.conversation_id
                    ORDER BY m.sent_at DESC, m.message_id DESC
                    LIMIT 1
                ) AS last_message_at,

                (
                    SELECT COUNT(*)
                    FROM order_messages m
                    WHERE m.conversation_id = c.conversation_id
                    AND m.sender_id <> ?
                    AND m.read_at IS NULL
                ) AS unread_count,

                DATE_FORMAT(
                    c.created_at,
                    '%Y-%m-%dT%H:%i:%s'
                ) AS created_at

            FROM order_conversations c

            INNER JOIN transactions t
                ON t.transaction_id = c.transaction_id

            INNER JOIN auctions a
                ON a.auction_id = t.auction_id

            INNER JOIN items i
                ON i.item_id = a.item_id

            INNER JOIN users other_user
                ON other_user.user_id = CASE
                    WHEN t.buyer_id = ? THEN t.seller_id
                    ELSE t.buyer_id
                END

            LEFT JOIN user_profiles other_profile
                ON other_profile.user_id = other_user.user_id

            WHERE (t.buyer_id = ? OR t.seller_id = ?)
            AND LOWER(t.payment_status) IN (
                'successful',
                'paid',
                'completed'
            )

            ORDER BY
                COALESCE(
                    (
                        SELECT MAX(m.sent_at)
                        FROM order_messages m
                        WHERE m.conversation_id = c.conversation_id
                    ),
                    c.created_at
                ) DESC`,
            [userId, userId, userId, userId]
        );
        res.json(serializeBigInts(
            conversations.map(conversation => ({
                ...conversation,
                purchase_price: Number(conversation.purchase_price),
                unread_count: Number(conversation.unread_count)
            }))
        ));
    } catch (error) {
        console.error("Chat inbox error:", error);
        res.status(500).json({
            error: "Could not get conversations"
        });
    } finally {
        if (connection) {
            await connection.end();
        }
    }
});

// POST
router.post("/transactions/:transactionId/conversation", requireAuth, async (req, res) => {
        let connection;
        try {
            const transactionId = validId(req.params.transactionId);
            const userId = Number(req.user.userId);
            if (!transactionId) {
                return res.status(400).json({
                    error: "Invalid transaction ID."
                });
            }

            connection = await storage.connection;
            const transactions = await connection.query(
                `SELECT
                    transaction_id,
                    buyer_id,
                    seller_id,
                    payment_status
                 FROM transactions
                 WHERE transaction_id = ?
                 AND (buyer_id = ? OR seller_id = ?)
                 LIMIT 1`,
                [transactionId, userId, userId]
            );

            if (transactions.length === 0) {
                return res.status(404).json({
                    error: "Purchase not found!"
                });
            }
            const transaction = transactions[0];
            if (!isPaid(transaction.payment_status)) {
                return res.status(403).json({
                    error: "Chat is only available after successful purchase"
                });
            }

// INSERT IGNORE prevents duplicate conversations becuase transaction id is UNIQUE in database
            await connection.query(
                `INSERT IGNORE INTO order_conversations (
                    transaction_id
                 ) VALUES (?)`,
                [transactionId]
            );
            const conversations = await connection.query(
                `SELECT conversation_id
                 FROM order_conversations
                 WHERE transaction_id = ?
                 LIMIT 1`,
                [transactionId]
            );

            if (conversations.length === 0) {
                throw new Error("Could not create conversation");
            }
            return res.status(200).json({
                message: "Conversation ready!",
                conversationId: String(
                    conversations[0].conversation_id
                )
            });
        } catch (error) {
            console.error("conversation creation error:", error);
            res.status(500).json({
                error: "Could not open conversation"
            });
        } finally {
            if (connection) {
                await connection.end();
            }
        }
    }
);

// retrieve messages and mark as read
router.get("/:conversationId/messages", requireAuth, async (req, res) => {
        let connection;
        try {
            const conversationId = validId(req.params.conversationId);
            const userId = Number(req.user.userId);

            if (!conversationId) {
                return res.status(400).json({
                    error: "Invalid conversation ID!"
                });
            }

            const requestedLimit = Number(req.query.limit);
            const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : DEFAULT_MESSAGE_LIMIT;
            connection = await storage.connection;
            const access = await connection.query(
                `SELECT
                    c.conversation_id,
                    t.transaction_id
                 FROM order_conversations c
                 INNER JOIN transactions t
                    ON t.transaction_id = c.transaction_id
                 WHERE c.conversation_id = ?
                 AND (t.buyer_id = ? OR t.seller_id = ?)
                 AND LOWER(t.payment_status) IN (
                    'successful',
                    'paid',
                    'completed'
                 )
                 LIMIT 1`,
                [conversationId, userId, userId]
            );
            if (access.length === 0) {
                return res.status(404).json({
                    error: "Conversation not foun!"
                });
            }

            // message readed func
            await connection.query(
                `UPDATE order_messages
                 SET read_at = CURRENT_TIMESTAMP
                 WHERE conversation_id = ?
                 AND sender_id <> ?
                 AND read_at IS NULL`,
                [conversationId, userId]
            );

            // latest messg loads
            const messages = await connection.query(
                `SELECT
                    m.message_id,
                    m.conversation_id,
                    m.sender_id,
                    sender.username AS sender_username,
                    sender_profile.profile_picture,
                    m.message_text,
                    DATE_FORMAT(
                        m.sent_at,
                        '%Y-%m-%dT%H:%i:%s'
                    ) AS sent_at,
                    DATE_FORMAT(
                        m.read_at,
                        '%Y-%m-%dT%H:%i:%s'
                    ) AS read_at

                 FROM order_messages m

                 INNER JOIN users sender
                    ON sender.user_id = m.sender_id

                 LEFT JOIN user_profiles sender_profile
                    ON sender_profile.user_id = sender.user_id

                 WHERE m.conversation_id = ?

                 ORDER BY m.sent_at DESC, m.message_id DESC
                 LIMIT ?`,
                [conversationId, limit]
            );
            messages.reverse();
            return res.json({
                conversationId: String(conversationId),
                messages: serializeBigInts(messages)
            });
        } catch (error) {
            console.error("Get messages error:", error);

            res.status(500).json({
                error: "Could not retrieve messages!"
            });
        } finally {
            if (connection) {
                await connection.end();
            }
        }
    }
);

// winner and owner of auction can recieve messages
router.post(
    "/:conversationId/messages",
    requireAuth,
    async (req, res) => {
        let connection;
        let transactionStarted = false;

        try {
            const conversationId = validId(req.params.conversationId);
            const userId = Number(req.user.userId);

            const messageText =
                typeof req.body?.message === "string"
                    ? req.body.message.trim()
                    : "";

            if (!conversationId) {
                return res.status(400).json({
                    error: "Invalid conversation ID!"
                });
            }

            if (!messageText) {
                return res.status(400).json({
                    error: "Message cannot be empty!"
                });
            }

            if (messageText.length > MAX_MESSAGE_LENGTH) {
                return res.status(400).json({
                    error: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`
                });
            }

            connection = await storage.connection;
            await connection.beginTransaction();
            transactionStarted = true;

            // Verify and identify recipient
            const access = await connection.query(
                `SELECT
                    c.conversation_id,
                    t.buyer_id,
                    t.seller_id,
                    t.payment_status
                 FROM order_conversations c
                 INNER JOIN transactions t
                    ON t.transaction_id = c.transaction_id
                 WHERE c.conversation_id = ?
                 AND (t.buyer_id = ? OR t.seller_id = ?)
                 LIMIT 1
                 FOR UPDATE`,
                [conversationId, userId, userId]
            );

            if (access.length === 0) {
                await connection.rollback();
                transactionStarted = false;
                return res.status(404).json({
                    error: "Conversation not found"
                });
            }

            const conversation = access[0];
            if (!isPaid(conversation.payment_status)) {
                await connection.rollback();
                transactionStarted = false;
                return res.status(403).json({
                    error: "Messaging is unavailable for this auction"
                });
            }

            const buyerId = Number(conversation.buyer_id);
            const sellerId = Number(conversation.seller_id);
            const recipientId = buyerId === userId ? sellerId : buyerId;

            // message save
            const messageResult = await connection.query(
                `INSERT INTO order_messages (
                    conversation_id,
                    sender_id,
                    message_text
                 ) VALUES (?, ?, ?)`,
                [conversationId, userId, messageText]
            );

            // notification for the other user
            const notificationText = messageText.length > 450
                ? `${messageText.slice(0, 450)}...`
                : messageText;

            await connection.query(
                `INSERT INTO notifications (
                    user_id,
                    title,
                    message,
                    type
                 ) VALUES (?, ?, ?, ?)`,
                [
                    recipientId,
                    `New message from ${req.user.username}`,
                    notificationText,
                    "message"
                ]
            );

            await connection.commit();
            transactionStarted = false;
            return res.status(201).json({
                message: "Message sent successfully!",
                messageId: String(messageResult.insertId),
                conversationId: String(conversationId)
            });
        } catch (error) {
            if (connection && transactionStarted) {
                try {
                    await connection.rollback();
                } catch (rollbackError) {
                    console.error("Chat rollback error:", rollbackError);
                }
            }

            console.error("Send message error:", error);
            res.status(500).json({
                error: "Could not send message!"
            });
        } finally {
            if (connection) {
                await connection.end();
            }
        }
    }
);

export default function createChatRoutes(database) {
    storage = database;
    return router;
}
