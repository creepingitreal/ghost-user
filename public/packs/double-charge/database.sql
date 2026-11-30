-- The Double Charge — database for the double-charge content pack
-- Kettle & Co Energy, customer support mirror taken Friday 14 March 2025, 09:00.

-- ============================================================
-- CUSTOMERS
-- ============================================================
DROP TABLE IF EXISTS customers;
CREATE TABLE customers (
    id            INTEGER PRIMARY KEY,
    name          TEXT,
    email         TEXT,
    tariff        TEXT,
    region        TEXT,
    app_platform  TEXT,   -- 'android', 'ios', or NULL if they don't use the app
    joined_on     TEXT
);

INSERT INTO customers VALUES
    (1, 'Maggie Thornbury', 'maggie.thornbury@example.com', 'Fixed Saver 12M', 'North West', 'ios', '2024-05-08'),
    (2, 'Dev Patel', 'dev.patel@example.com', 'Flex Variable', 'London', 'android', '2024-02-22'),
    (3, 'Siobhan Kelly', 'siobhan.kelly@example.com', 'Fixed Saver 12M', 'Midlands', 'ios', '2019-01-03'),
    (4, 'Arthur Penrose', 'arthur.penrose@example.com', 'Flex Variable', 'South West', 'android', '2023-10-01'),
    (5, 'Priya Raman', 'priya.raman@example.com', 'Flex Variable', 'Midlands', 'android', '2020-08-19'),
    (6, 'Tom Ashworth', 'tom.ashworth@example.com', 'Green Fixed 24M', 'North West', NULL, '2020-12-14'),
    (7, 'Grace Okafor', 'grace.okafor@example.com', 'Green Fixed 24M', 'Wales', 'ios', '2020-04-25'),
    (8, 'Hamish MacLeod', 'hamish.macleod@example.com', 'Green Fixed 24M', 'Yorkshire', 'android', '2019-07-04'),
    (9, 'Wendy Fairclough', 'wendy.fairclough@example.com', 'Green Fixed 24M', 'Scotland', NULL, '2023-05-26'),
    (10, 'Kofi Mensah', 'kofi.mensah@example.com', 'Fixed Saver 12M', 'North East', 'android', '2023-02-13'),
    (11, 'Lucy Brennan', 'lucy.brennan@example.com', 'Fixed Saver 12M', 'Wales', 'ios', '2024-10-28'),
    (12, 'Raj Malhotra', 'raj.malhotra@example.com', 'Green Fixed 24M', 'South West', 'android', '2024-02-02'),
    (13, 'Edith Crabtree', 'edith.crabtree@example.com', 'Flex Variable', 'Wales', NULL, '2019-04-28'),
    (14, 'Oliver Nash', 'oliver.nash@example.com', 'Fixed Saver 12M', 'Midlands', 'android', '2021-08-21'),
    (15, 'Fatima Hussain', 'fatima.hussain@example.com', 'Green Fixed 24M', 'London', 'ios', '2021-06-07'),
    (16, 'Gareth Lloyd', 'gareth.lloyd@example.com', 'Green Fixed 24M', 'Yorkshire', 'android', '2023-11-06'),
    (17, 'Bea Whitlock', 'bea.whitlock@example.com', 'Flex Variable', 'London', NULL, '2022-07-09'),
    (18, 'Callum Reid', 'callum.reid@example.com', 'Flex Variable', 'Scotland', 'ios', '2019-04-27'),
    (19, 'Nina Kowalski', 'nina.kowalski@example.com', 'Fixed Saver 12M', 'Scotland', 'android', '2022-05-03'),
    (20, 'Stan Bellamy', 'stan.bellamy@example.com', 'Flex Variable', 'Scotland', NULL, '2020-11-16'),
    (21, 'Yasmin Ali', 'yasmin.ali@example.com', 'Economy 7', 'North East', 'android', '2020-05-05'),
    (22, 'Percy Hollis', 'percy.hollis@example.com', 'Flex Variable', 'Wales', 'ios', '2024-10-14'),
    (23, 'Dolores Quinn', 'dolores.quinn@example.com', 'Economy 7', 'Scotland', 'android', '2020-03-17'),
    (24, 'Jamal Carter', 'jamal.carter@example.com', 'Economy 7', 'Yorkshire', 'android', '2019-02-05'),
    (25, 'Rosie Tamworth', 'rosie.tamworth@example.com', 'Flex Variable', 'Midlands', NULL, '2023-02-13'),
    (26, 'Ivan Petrov', 'ivan.petrov@example.com', 'Economy 7', 'North East', 'android', '2023-05-18'),
    (27, 'Hattie Greaves', 'hattie.greaves@example.com', 'Fixed Saver 12M', 'Yorkshire', 'ios', '2024-09-25'),
    (28, 'Sam Okoro', 'sam.okoro@example.com', 'Green Fixed 24M', 'Scotland', NULL, '2019-05-14'),
    (29, 'Martha Pugh', 'martha.pugh@example.com', 'Flex Variable', 'North East', 'android', '2019-12-24'),
    (30, 'Leon Fisher', 'leon.fisher@example.com', 'Green Fixed 24M', 'London', 'ios', '2023-02-28');

-- ============================================================
-- TICKETS
-- ============================================================
DROP TABLE IF EXISTS tickets;
CREATE TABLE tickets (
    id           INTEGER PRIMARY KEY,
    customer_id  INTEGER,
    opened_at    TEXT,
    channel      TEXT,    -- 'phone', 'email', 'chat'
    category     TEXT,    -- 'billing', 'tariff', 'meter', 'account', 'outage'
    subject      TEXT,
    status       TEXT,
    agent        TEXT
);

INSERT INTO tickets VALUES
    (1001, 17, '2025-03-03 09:14:00', 'phone', 'meter', 'Meter reading won''t submit', 'resolved', 'Ana'),
    (1002, 6, '2025-03-03 15:02:00', 'email', 'account', 'Change of address', 'resolved', 'Ana'),
    (1003, 11, '2025-03-04 10:45:00', 'chat', 'billing', 'Was I charged twice for January?', 'resolved', 'Kwame'),
    (1004, 25, '2025-03-04 16:20:00', 'email', 'meter', 'Smart meter showing 0 kWh for a week', 'resolved', 'Bev'),
    (1005, 3, '2025-03-05 11:03:00', 'chat', 'account', 'Forgot my password again, sorry', 'resolved', 'Ana'),
    (1006, 20, '2025-03-05 14:40:00', 'phone', 'outage', 'Power cut on Elm Street?', 'resolved', 'Bev'),
    (1007, 9, '2025-03-06 09:55:00', 'email', 'billing', 'Can I pay quarterly instead?', 'resolved', 'Kwame'),
    (1008, 28, '2025-03-06 13:12:00', 'chat', 'tariff', 'When does my fix end?', 'resolved', 'Bev'),
    (1009, 13, '2025-03-07 10:01:00', 'phone', 'meter', 'Engineer didn''t turn up', 'resolved', 'Ana'),
    (1010, 1, '2025-03-07 17:30:00', 'chat', 'account', 'Add my partner to the account', 'resolved', 'Bev'),
    (1011, 30, '2025-03-10 09:40:00', 'email', 'billing', 'Where can I download my bill?', 'resolved', 'Kwame'),
    (1012, 15, '2025-03-10 12:22:00', 'chat', 'meter', 'In-home display flashing red. Should I panic?', 'resolved', 'Rhys'),
    (1013, 18, '2025-03-11 10:08:00', 'phone', 'tariff', 'Is Economy 7 worth it?', 'resolved', 'Bev'),
    (1014, 27, '2025-03-11 15:50:00', 'email', 'account', 'Moving house next month', 'open', 'Ana'),
    (1015, 5, '2025-03-12 08:51:00', 'chat', 'billing', 'Charged twice for my March bill', 'open', 'Kwame'),
    (1016, 8, '2025-03-12 09:40:00', 'phone', 'billing', 'Double payment taken from my card!!', 'open', 'Ana'),
    (1017, 22, '2025-03-12 09:58:00', 'email', 'tariff', 'Prices going up AGAIN?', 'open', 'Ana'),
    (1018, 10, '2025-03-12 10:41:00', 'chat', 'billing', 'You took my money twice', 'open', 'Bev'),
    (1019, 6, '2025-03-12 10:59:00', 'email', 'tariff', 'Unsubscribe me from price emails', 'open', 'Ana'),
    (1020, 17, '2025-03-12 11:20:00', 'phone', 'tariff', 'What does the price change mean for me?', 'open', 'Bev'),
    (1021, 12, '2025-03-12 12:02:00', 'chat', 'billing', 'App charged me twice, kettle now costs more than my bill', 'open', 'Rhys'),
    (1022, 13, '2025-03-12 12:35:00', 'email', 'tariff', 'Prices doubled?! Explain please', 'open', 'Ana'),
    (1023, 14, '2025-03-12 14:10:00', 'phone', 'billing', 'Double charge on my bank statement', 'open', 'Ana'),
    (1024, 23, '2025-03-12 14:30:00', 'chat', 'billing', 'Paid twice. No, THREE times. Help', 'open', 'Ana'),
    (1025, 25, '2025-03-12 15:05:00', 'email', 'tariff', 'Is my fixed price fixed or not', 'open', 'Lauren'),
    (1026, 3, '2025-03-12 16:12:00', 'chat', 'billing', 'Bill looks higher than last month', 'open', 'Lauren'),
    (1027, 16, '2025-03-12 16:40:00', 'email', 'billing', 'Why was I charged twice today?', 'open', 'Kwame'),
    (1028, 20, '2025-03-12 17:25:00', 'phone', 'outage', 'Lights flickering, is it you or me', 'resolved', 'Lauren'),
    (1029, 19, '2025-03-12 19:15:00', 'chat', 'billing', 'Double charged via the app', 'open', 'Kwame'),
    (1030, 28, '2025-03-12 21:03:00', 'email', 'tariff', 'Price change email had a typo', 'open', 'Lauren'),
    (1031, 23, '2025-03-13 08:02:00', 'phone', 'billing', 'Still charged three times. Still cross.', 'open', 'Rhys'),
    (1032, 21, '2025-03-13 08:44:00', 'chat', 'billing', 'Taken twice from my account?!', 'open', 'Kwame'),
    (1033, 9, '2025-03-13 09:30:00', 'email', 'account', 'Update my phone number', 'resolved', 'Lauren'),
    (1034, 1, '2025-03-13 10:12:00', 'chat', 'tariff', 'Can I switch to Green Fixed before prices change?', 'open', 'Rhys'),
    (1035, 24, '2025-03-13 11:05:00', 'email', 'billing', 'Duplicate... no, DOUBLE payment for March', 'open', 'Lauren'),
    (1036, 7, '2025-03-13 13:20:00', 'chat', 'billing', 'How do I set up direct debit?', 'open', 'Bev'),
    (1037, 15, '2025-03-13 15:48:00', 'phone', 'meter', 'Meter reading reminder came twice', 'resolved', 'Bev'),
    (1038, 26, '2025-03-13 16:30:00', 'chat', 'billing', 'Charged twice on Thursday morning', 'open', 'Rhys'),
    (1039, 11, '2025-03-14 08:15:00', 'email', 'tariff', 'Price change: what''s my new unit rate?', 'open', 'Ana'),
    (1040, 30, '2025-03-14 08:40:00', 'chat', 'billing', 'Payment confirmation email never came', 'open', 'Ana');

-- ============================================================
-- PAYMENTS
-- ============================================================
DROP TABLE IF EXISTS payments;
CREATE TABLE payments (
    id           INTEGER PRIMARY KEY,
    bill_id      INTEGER,
    customer_id  INTEGER,
    amount       REAL,    -- pounds
    channel      TEXT,    -- 'app', 'web', 'direct_debit'
    taken_at     TEXT,
    status       TEXT
);

INSERT INTO payments VALUES
    (1, 4029, 29, 84.73, 'web', '2025-02-12 13:11:17', 'succeeded'),
    (2, 4024, 24, 162.0, 'web', '2025-02-13 08:06:42', 'succeeded'),
    (3, 4021, 21, 90.94, 'web', '2025-02-13 15:08:46', 'succeeded'),
    (4, 4007, 7, 74.54, 'web', '2025-02-14 10:03:15', 'succeeded'),
    (5, 4017, 17, 89.21, 'direct_debit', '2025-02-15 07:37:35', 'succeeded'),
    (6, 4028, 28, 112.34, 'direct_debit', '2025-02-15 19:55:06', 'succeeded'),
    (7, 4030, 30, 173.68, 'app', '2025-02-17 19:55:54', 'succeeded'),
    (8, 4025, 25, 115.07, 'direct_debit', '2025-02-17 20:46:03', 'succeeded'),
    (9, 4016, 16, 100.52, 'web', '2025-02-17 21:33:28', 'succeeded'),
    (10, 4010, 10, 123.18, 'app', '2025-02-18 19:08:08', 'succeeded'),
    (11, 4004, 4, 108.61, 'app', '2025-02-18 19:59:33', 'succeeded'),
    (12, 4013, 13, 128.6, 'direct_debit', '2025-02-19 13:13:59', 'succeeded'),
    (13, 4018, 18, 88.63, 'app', '2025-02-20 07:14:04', 'succeeded'),
    (14, 5006, 6, 198.59, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (15, 5009, 9, 130.27, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (16, 5013, 13, 113.74, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (17, 5017, 17, 125.53, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (18, 5020, 20, 209.29, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (19, 5025, 25, 205.15, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (20, 5028, 28, 170.94, 'direct_debit', '2025-03-10 06:00:00', 'succeeded'),
    (21, 5022, 22, 166.35, 'web', '2025-03-10 09:12:00', 'succeeded'),
    (22, 5027, 27, 139.04, 'web', '2025-03-11 17:45:30', 'succeeded'),
    (23, 5004, 4, 184.58, 'app', '2025-03-11 19:22:48', 'succeeded'),
    (24, 5005, 5, 205.19, 'app', '2025-03-12 08:17:05', 'succeeded'),
    (25, 5005, 5, 205.19, 'app', '2025-03-12 08:17:36', 'succeeded'),
    (26, 5001, 1, 140.3, 'app', '2025-03-12 08:40:00', 'succeeded'),
    (27, 5008, 8, 80.78, 'app', '2025-03-12 09:02:40', 'succeeded'),
    (28, 5008, 8, 80.78, 'app', '2025-03-12 09:03:11', 'succeeded'),
    (29, 5010, 10, 88.13, 'app', '2025-03-12 10:26:12', 'succeeded'),
    (30, 5010, 10, 88.13, 'app', '2025-03-12 10:26:43', 'succeeded'),
    (31, 5003, 3, 209.89, 'app', '2025-03-12 10:55:09', 'succeeded'),
    (32, 5012, 12, 64.09, 'app', '2025-03-12 11:48:03', 'succeeded'),
    (33, 5012, 12, 64.09, 'app', '2025-03-12 11:48:34', 'succeeded'),
    (34, 5014, 14, 207.72, 'app', '2025-03-12 13:05:51', 'succeeded'),
    (35, 5014, 14, 207.72, 'app', '2025-03-12 13:06:22', 'succeeded'),
    (36, 5007, 7, 186.55, 'app', '2025-03-12 14:20:33', 'succeeded'),
    (37, 5016, 16, 176.53, 'app', '2025-03-12 15:33:20', 'succeeded'),
    (38, 5016, 16, 176.53, 'app', '2025-03-12 15:33:51', 'succeeded'),
    (39, 5019, 19, 203.38, 'app', '2025-03-12 18:12:09', 'succeeded'),
    (40, 5019, 19, 203.38, 'app', '2025-03-12 18:12:40', 'succeeded'),
    (41, 5011, 11, 117.16, 'app', '2025-03-12 19:03:27', 'succeeded'),
    (42, 5021, 21, 141.14, 'app', '2025-03-12 20:41:37', 'succeeded'),
    (43, 5021, 21, 141.14, 'app', '2025-03-12 20:42:08', 'succeeded'),
    (44, 5023, 23, 129.67, 'app', '2025-03-12 22:07:14', 'succeeded'),
    (45, 5023, 23, 129.67, 'app', '2025-03-12 22:07:45', 'succeeded'),
    (46, 5023, 23, 129.67, 'app', '2025-03-12 22:08:12', 'succeeded'),
    (47, 5024, 24, 100.99, 'app', '2025-03-13 07:58:02', 'succeeded'),
    (48, 5024, 24, 100.99, 'app', '2025-03-13 07:58:33', 'succeeded'),
    (49, 5015, 15, 96.11, 'app', '2025-03-13 08:30:02', 'succeeded'),
    (50, 5026, 26, 144.77, 'app', '2025-03-13 09:15:45', 'succeeded'),
    (51, 5026, 26, 144.77, 'app', '2025-03-13 09:16:16', 'succeeded'),
    (52, 5029, 29, 63.86, 'app', '2025-03-13 11:30:28', 'succeeded'),
    (53, 5029, 29, 63.86, 'app', '2025-03-13 11:30:59', 'succeeded'),
    (54, 5018, 18, 120.57, 'app', '2025-03-13 12:01:59', 'succeeded'),
    (55, 5002, 2, 62.84, 'app', '2025-03-13 13:44:10', 'succeeded'),
    (56, 5002, 2, 62.84, 'app', '2025-03-13 13:44:41', 'succeeded'),
    (57, 5030, 30, 145.55, 'web', '2025-03-14 08:05:11', 'succeeded');

-- ============================================================
-- APP RELEASES
-- ============================================================
DROP TABLE IF EXISTS app_releases;
CREATE TABLE app_releases (
    id           INTEGER PRIMARY KEY,
    version      TEXT,
    platform     TEXT,    -- 'android' or 'ios'
    released_at  TEXT,
    notes        TEXT
);

INSERT INTO app_releases VALUES
    (1, '7.3.0', 'android', '2025-01-28 09:00:00', 'Dark mode. Your eyes are welcome.'),
    (2, '7.3.0', 'ios', '2025-01-30 09:00:00', 'Dark mode. Your eyes are welcome.'),
    (3, '7.3.1', 'android', '2025-02-26 10:30:00', 'Bug fixes and performance improvements'),
    (4, '7.3.1', 'ios', '2025-03-04 11:00:00', 'Bug fixes and performance improvements'),
    (5, '7.4.0', 'android', '2025-03-12 07:45:00', 'New: one-tap bill payment! Pay faster than you can boil a kettle.'),
    (6, '7.3.2', 'ios', '2025-03-12 10:00:00', 'Meter reading reminders now arrive on time'),
    (7, '7.4.1', 'android', '2025-03-13 14:10:00', 'Bug fixes and performance improvements');

-- ============================================================
-- EMAILS (marketing campaigns)
-- ============================================================
DROP TABLE IF EXISTS emails;
CREATE TABLE emails (
    id          INTEGER PRIMARY KEY,
    campaign    TEXT,
    subject     TEXT,
    sent_at     TEXT,
    recipients  INTEGER
);

INSERT INTO emails VALUES
    (1, 'feb-newsletter', 'Kettle & Co: your February energy tips', '2025-02-14 10:00:00', 30),
    (2, 'smart-meter-push', 'Get a free smart meter (yes, free)', '2025-03-03 12:00:00', 12),
    (3, 'price-change-apr', 'Your prices are changing on 1 April', '2025-03-12 09:30:00', 30),
    (4, 'survey', 'How did we do? (2 minutes, promise)', '2025-03-13 16:00:00', 18);
