USE BAWAdb;

-- users (1 id is admin btw and the password for the admin acc is AdminPassword1 this doesn't)
INSERT INTO users (
    user_id,
    username,
    email,
    password_hash,
    created_at,
    account_status
)
VALUES
(
    1,
    'BAWA Admin',
    'admin@bawa.local',
    '$2b$10$1trurG3cYzepM3M5qpyWhOSnUwyMpnfsyBPvAFJ3NLq7u.EuVpFhO',
    '2026-11-09 10:00:00',
    'Active'
),
(
    2,
    'test buyer',
    'testbuyer@gmail.com',
    'dummy_hash_2',
    '2026-11-09 10:30:00',
    'Active'
);

-- Wallets
INSERT INTO wallets (
    wallet_id,
    user_id,
    available_balance,
    reserved_balance
)
VALUES
    (1, 1, 1000.00, 0.00),
    (2, 2, 1000.00, 0.00);


-- Wallet transactions
INSERT INTO wallet_transactions (
    wallet_transaction_id,
    wallet_id,
    transaction_type,
    amount,
    available_balance_after,
    reserved_balance_after,
    description,
    status
)
VALUES (
    1, 1, 'initial_credit', 1000.00, 1000.00, 0.00,
    'Initial BAWA demo credits', 'Completed'
),
(
    2, 2, 'initial_credit', 1000.00, 1000.00, 0.00,
    'Initial BAWA demo credits', 'Completed'
);

-- profiles
INSERT INTO user_profiles (
    profile_id, user_id, first_name, last_name, phone_number,
    profile_picture, address, city, postal_code, country
)
VALUES (
    1, 1, 'BAWA', 'Admin', '+358 44 2223456',
    '/default-profile.svg', 'twinstreet', 'TwinCity', '01666', 'Finland'
);

-- categories
INSERT INTO categories (category_name)
VALUES
('Electronics'),
('Clothing'),
('Furniture'),
('Vehicles'),
('Collectibles'),
('Sports'),
('HomeAndGarden'),
('Books'),
('ToysAndGames'),
('Other'),
('Medieval');

-- items
INSERT INTO items (
    item_id, seller_id, category_id, title, description,
    item_condition, brand, model, created_at, updated_at, deleted_at
)
VALUES (
    1, 1,
    (SELECT category_id FROM categories WHERE category_name = 'Medieval'),
    'Catapult', 'This catapult shoots dummies',
    'Very good', 'LockheadMartin', 'Dummyblaster 01',
    '2026-11-09 10:00:00', '2026-11-10 10:00:00', NULL
);

-- item images
INSERT INTO item_images (image_id, item_id, image_url, is_primary, uploaded_at)
VALUES (1, 1, 'https://jambo.png', TRUE, '2026-11-09 10:05:00');

-- auctions
INSERT INTO auctions (
    auction_id, item_id, winner_id, starting_price, current_price,
    minimum_increment, reserve_price, start_time, end_time, status
)
VALUES (
    1, 1, 2, 50.00, 110.00, 1.00, 100.00,
    '2026-11-09 11:00:00', '2026-11-11 10:00:00', 'ended'
);

-- bids
INSERT INTO bids (bid_id, auction_id, bidder_id, bid_amount, amount_of_bids, bid_time, status)
VALUES (1, 1, 2, 110.00, 1, '2026-11-10 15:00:00', 'won');

-- watchlist
INSERT INTO watchlist (watchlist_id, user_id, auction_id)
VALUES (1, 2, 1);

-- AI config
INSERT INTO ai_configuration (
    config_id, user_id, provider, model, encrypted_api_key, created_at, deleted_at
)
VALUES (
    1, 1, 'Claude', 'claude-sonnet-4-5', 'placeholder-encrypted-key',
    '2026-11-09 10:10:00', NULL
);

-- AI conversation
INSERT INTO ai_conversations (conversation_id, user_id, title)
VALUES (1, 1, 'Help me navigate this website');

-- AI messages
INSERT INTO ai_messages (message_id, conversation_id, role, content, created_at)
VALUES
(1, 1, 'user', 'How do I place a bid?', '2026-11-11 10:00:00'),
(2, 1, 'assistant', 'Open an active auction and enter an amount higher than the current price.', '2026-11-11 10:00:05');

-- notifications
INSERT INTO notifications (notification_id, user_id, title, message, type, is_read)
VALUES
(1, 1, 'Email address confirmation', 'Confirm your email address!', 'warning', 0),
(2, 2, 'Auction won', 'You won the auction for Catapult!', 'info', 0);

-- transactions
INSERT INTO transactions (
    transaction_id, auction_id, buyer_id, seller_id,
    amount, payment_status, created_at, paid_at
)
VALUES (
    1, 1, 2, 1, 110.00, 'Successful',
    '2026-11-11 10:27:00', '2026-11-11 10:30:00'
);

-- create a conversation for the completed purchase
INSERT INTO order_conversations (
    conversation_id,
    transaction_id
)
VALUES (
    1,
    1
);

-- add example messages between buyer and seller
INSERT INTO order_messages (
    message_id,
    conversation_id,
    sender_id,
    message_text,
    sent_at
)
VALUES
(
    1,
    1,
    2,
    'Hello! I won the auction for the Catapult. When could you ship it?',
    '2026-11-11 11:00:00'
),
(
    2,
    1,
    1,
    'Hello! Congratulations on winning. I can arrange shipping tomorrow.',
    '2026-11-11 11:05:00'
),
(
    3,
    1,
    2,
    'That sounds good. Thank you!',
    '2026-11-11 11:10:00'
);