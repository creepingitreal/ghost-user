-- ============================================================
-- database.sql template
-- ============================================================
-- Your case's database: the tables learners investigate.
-- It runs once when the pack loads, then the database is read-only.
--
-- Write MySQL-style SQL. It runs on SQLite, so:
--   * use INTEGER, REAL and TEXT column types
--   * store dates and times as TEXT, e.g. '2024-06-03 02:14:00'
--   * store decimals as REAL (5/2 = 2 in integer maths)
--   * no stored procedures, triggers or user variables
--
-- Replace the example tables below with your own. Keep the
-- DROP TABLE IF EXISTS lines so the script can run more than once.
-- ============================================================


-- ── suspects ────────────────────────────────────────────────
DROP TABLE IF EXISTS suspects;
CREATE TABLE suspects (
    id         INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    role       TEXT,
    joined_at  TEXT
);

INSERT INTO suspects VALUES
    (1, 'Ada Park',    'engineer', '2023-01-09'),
    (2, 'Ben Ortiz',   'analyst',  '2023-04-17'),
    (3, 'Cleo Brandt', 'manager',  '2022-11-02');


-- ── visits ──────────────────────────────────────────────────
-- Each row references a suspect by id, so learners can JOIN.
DROP TABLE IF EXISTS visits;
CREATE TABLE visits (
    id          INTEGER PRIMARY KEY,
    suspect_id  INTEGER NOT NULL REFERENCES suspects(id),
    room        TEXT NOT NULL,
    visited_at  TEXT NOT NULL
);

INSERT INTO visits VALUES
    (1, 1, 'lobby',  '2024-06-03 08:55:00'),
    (2, 2, 'lobby',  '2024-06-03 09:10:00'),
    (3, 3, 'vault',  '2024-06-03 23:42:00'),
    (4, 2, 'office', '2024-06-03 12:30:00');
