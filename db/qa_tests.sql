-- =============================================================================
-- Member 4: Raw SQL QA Test Script (BookBase / Order Processing System)
-- Run AFTER db/schema.sql, db/triggers.sql, and db/seed.sql.
--
-- IMPORTANT:
--   Tests marked [EXPECTED ERROR] are designed to fail at the database level.
--   Run each section individually, OR use `mysql --force` inside Docker:
--     docker exec -i <mysql_container> mysql -u root -p --force <db_name> < db/qa_tests.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- TEST 1: Negative stock & negative threshold protection
-- Enforced by trg_prevent_negative_stock (BEFORE UPDATE) + CHECK constraints.
-- -----------------------------------------------------------------------------
SELECT '=== TEST 1A: UPDATE stock_qty to negative [EXPECTED ERROR] ===' AS test_step;
UPDATE books SET stock_qty = -5 WHERE isbn = '978-0-13-468599-1';

SELECT '=== TEST 1B: UPDATE threshold to negative [EXPECTED ERROR] ===' AS test_step;
UPDATE books SET threshold = -1 WHERE isbn = '978-0-13-468599-1';

SELECT '=== TEST 1C: INSERT book with negative stock [EXPECTED ERROR] ===' AS test_step;
INSERT INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold)
VALUES ('978-0-00-000000-0', 'Invalid Negative Stock Book', 'Science', 2026, 1, 10.00, -3, 5);

-- -----------------------------------------------------------------------------
-- TEST 2: Auto-replenish exact boundary (>= threshold -> < threshold) & no duplicate
-- Uses Clean Code (978-0-13-235088-4): seeded stock_qty = 25, threshold = 8.
-- -----------------------------------------------------------------------------
SELECT '=== TEST 2: Auto-replenish crossing & deduplication ===' AS test_step;
START TRANSACTION;

SELECT COUNT(*) AS before_orders
FROM publisher_orders WHERE isbn = '978-0-13-235088-4';

-- 25 -> 8 (hits threshold exactly, must NOT create an order)
UPDATE books SET stock_qty = 8 WHERE isbn = '978-0-13-235088-4';
SELECT COUNT(*) AS after_drop_to_threshold
FROM publisher_orders WHERE isbn = '978-0-13-235088-4';

-- 8 -> 7 (crosses from >= to <, MUST create exactly 1 Pending order of qty 50)
UPDATE books SET stock_qty = 7 WHERE isbn = '978-0-13-235088-4';
SELECT order_id, isbn, quantity, status
FROM publisher_orders WHERE isbn = '978-0-13-235088-4' ORDER BY order_id DESC;

-- 7 -> 6 (already below threshold, must NOT create a duplicate order)
UPDATE books SET stock_qty = 6 WHERE isbn = '978-0-13-235088-4';
SELECT COUNT(*) AS after_second_drop_below_threshold
FROM publisher_orders WHERE isbn = '978-0-13-235088-4';

ROLLBACK;

-- -----------------------------------------------------------------------------
-- TEST 3: Confirm Pending publisher order increments stock by ordered quantity
-- Uses Order #1 (978-0-26-203384-8, qty = 50, seeded stock_qty = 4 -> 54).
-- -----------------------------------------------------------------------------
SELECT '=== TEST 3: Confirm Pending order (+50 stock) ===' AS test_step;
START TRANSACTION;

SELECT isbn, stock_qty AS stock_before FROM books WHERE isbn = '978-0-26-203384-8';

UPDATE publisher_orders SET status = 'Confirmed' WHERE order_id = 1;

SELECT isbn, stock_qty AS stock_after FROM books WHERE isbn = '978-0-26-203384-8';
SELECT order_id, status FROM publisher_orders WHERE order_id = 1;

ROLLBACK;

-- -----------------------------------------------------------------------------
-- TEST 4: Double confirmation & immutability guard on Confirmed orders
-- Uses already-Confirmed Order #4 (978-0-26-203384-8, qty = 50).
-- -----------------------------------------------------------------------------
SELECT '=== TEST 4A: Re-confirm Confirmed order (stock MUST NOT change) ===' AS test_step;
START TRANSACTION;
SELECT stock_qty AS stock_before_reconfirm FROM books WHERE isbn = '978-0-26-203384-8';
UPDATE publisher_orders SET status = 'Confirmed' WHERE order_id = 4;
SELECT stock_qty AS stock_after_reconfirm FROM books WHERE isbn = '978-0-26-203384-8';
ROLLBACK;

SELECT '=== TEST 4B: Revert Confirmed -> Pending [EXPECTED ERROR] ===' AS test_step;
UPDATE publisher_orders SET status = 'Pending' WHERE order_id = 4;

SELECT '=== TEST 4C: Change quantity on Confirmed order [EXPECTED ERROR] ===' AS test_step;
UPDATE publisher_orders SET quantity = 99 WHERE order_id = 4;

SELECT '=== TEST 4D: Change ISBN on Confirmed order [EXPECTED ERROR] ===' AS test_step;
UPDATE publisher_orders SET isbn = '978-0-13-468599-1' WHERE order_id = 4;

-- -----------------------------------------------------------------------------
-- TEST 5: Historical unit_price snapshot protection
-- Changing books.price must NOT alter past order totals or sales reports.
-- -----------------------------------------------------------------------------
SELECT '=== TEST 5: Snapshot unit_price invariance ===' AS test_step;
START TRANSACTION;

SELECT COALESCE(SUM(quantity * unit_price), 0) AS revenue_before_price_change
FROM customer_order_items WHERE isbn = '978-0-13-468599-1';

UPDATE books SET price = 999.00 WHERE isbn = '978-0-13-468599-1';

SELECT COALESCE(SUM(quantity * unit_price), 0) AS revenue_after_price_change
FROM customer_order_items WHERE isbn = '978-0-13-468599-1';

ROLLBACK;

-- -----------------------------------------------------------------------------
-- TEST 6: ON DELETE RESTRICT protection on historical records
-- -----------------------------------------------------------------------------
SELECT '=== TEST 6A: Delete book with order history [EXPECTED ERROR 1451] ===' AS test_step;
DELETE FROM books WHERE isbn = '978-0-26-203384-8';

SELECT '=== TEST 6B: Delete publisher referenced by books [EXPECTED ERROR 1451] ===' AS test_step;
DELETE FROM publishers WHERE publisher_id = 1;

-- -----------------------------------------------------------------------------
-- TEST 7: Report (b) 3-month date-boundary proof
-- Expected: karim.samir ($400 at 120d + $50 at 50d) is EXCLUDED in 3-month view,
-- but jumps to #2 ($450) when the 3-month filter is removed.
-- -----------------------------------------------------------------------------
SELECT '=== TEST 7A: Top 5 Customers (Last 3 Months — actual report query) ===' AS test_step;
SELECT u.username, COUNT(co.order_id) AS orders_count, SUM(co.total_price) AS total_spent
FROM customer_orders co
JOIN users u ON u.user_id = co.user_id
WHERE u.role = 'customer'
  AND co.order_date >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
GROUP BY u.user_id, u.username
ORDER BY total_spent DESC, u.user_id ASC
LIMIT 5;

SELECT '=== TEST 7B: Top 5 Customers (All-Time — comparison without boundary) ===' AS test_step;
SELECT u.username, COUNT(co.order_id) AS orders_count, SUM(co.total_price) AS total_spent
FROM customer_orders co
JOIN users u ON u.user_id = co.user_id
WHERE u.role = 'customer'
GROUP BY u.user_id, u.username
ORDER BY total_spent DESC, u.user_id ASC
LIMIT 5;

-- -----------------------------------------------------------------------------
-- TEST 8: Multi-author search deduplication check
-- Expected: exactly 1 row for 978-0-26-203384-8 with 3 aggregated authors.
-- -----------------------------------------------------------------------------
SELECT '=== TEST 8: Multi-author deduplication ===' AS test_step;
SELECT b.isbn, b.title, GROUP_CONCAT(a.name ORDER BY a.name SEPARATOR ', ') AS authors
FROM books b
JOIN book_authors ba ON ba.isbn = b.isbn
JOIN authors a ON a.author_id = ba.author_id
WHERE b.isbn = '978-0-26-203384-8'
GROUP BY b.isbn, b.title;

-- -----------------------------------------------------------------------------
-- TEST 9: ACID Checkout Rollback & Trigger Chaining
-- (Verify cart clearing `DELETE FROM cart_items WHERE user_id = ?;` after Member 3 merges.)
-- -----------------------------------------------------------------------------
SELECT '=== TEST 9A: Checkout ROLLBACK when 2nd item exceeds stock ===' AS test_step;
START TRANSACTION;

INSERT INTO customer_orders (user_id, total_price) VALUES (2, 7965.00);
SET @qa_order_id = LAST_INSERT_ID();

INSERT INTO customer_order_items (order_id, isbn, quantity, unit_price) VALUES
  (@qa_order_id, '978-0-13-468599-1', 1, 45.00),
  (@qa_order_id, '978-0-26-203384-8', 99, 80.00);

-- First deduction succeeds temporarily (20 -> 19)
UPDATE books SET stock_qty = stock_qty - 1 WHERE isbn = '978-0-13-468599-1';

-- Second deduction MUST fail [EXPECTED ERROR: Stock quantity cannot be negative]
UPDATE books SET stock_qty = stock_qty - 99 WHERE isbn = '978-0-26-203384-8';

-- Simulate backend catch -> ROLLBACK
ROLLBACK;

-- Confirm BOTH books remain unchanged (20 and 4) and orphan order is gone (0 rows)
SELECT isbn, stock_qty FROM books WHERE isbn IN ('978-0-13-468599-1', '978-0-26-203384-8');
SELECT COUNT(*) AS leftover_order_rows FROM customer_orders WHERE order_id = @qa_order_id;

SELECT '=== TEST 9B: Trigger chaining on customer purchase (25 -> 5 < threshold 8) ===' AS test_step;
START TRANSACTION;
UPDATE books SET stock_qty = stock_qty - 20 WHERE isbn = '978-0-13-235088-4';
SELECT isbn, stock_qty, threshold FROM books WHERE isbn = '978-0-13-235088-4';
SELECT order_id, isbn, quantity, status
FROM publisher_orders WHERE isbn = '978-0-13-235088-4' ORDER BY order_id DESC;
ROLLBACK;