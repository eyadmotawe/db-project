-- Combined database triggers
-- Run after db/schema.sql.
-- Member 2 (Moneim): trg_prevent_negative_stock, trg_auto_replenish
-- Member 4: trg_guard_publisher_order_update, trg_confirm_publisher_order

DROP TRIGGER IF EXISTS trg_prevent_negative_stock;
DROP TRIGGER IF EXISTS trg_auto_replenish;
DROP TRIGGER IF EXISTS trg_guard_publisher_order_update;
DROP TRIGGER IF EXISTS trg_confirm_publisher_order;

DELIMITER $$

-- Member 2: inventory integrity and automatic replenishment.
CREATE TRIGGER trg_prevent_negative_stock
BEFORE UPDATE ON books
FOR EACH ROW
BEGIN
    IF NEW.stock_qty < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stock quantity cannot be negative';
    END IF;

    IF NEW.threshold < 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Stock threshold cannot be negative';
    END IF;
END$$

CREATE TRIGGER trg_auto_replenish
AFTER UPDATE ON books
FOR EACH ROW
BEGIN
    -- Create exactly one replenishment order when stock crosses from
    -- at/above the threshold to below it.
    IF NEW.stock_qty < OLD.stock_qty
       AND OLD.stock_qty >= OLD.threshold
       AND NEW.stock_qty < NEW.threshold THEN
        INSERT INTO publisher_orders (isbn, quantity, status)
        VALUES (NEW.isbn, 50, 'Pending');
    END IF;
END$$

-- Member 4: publisher order confirmation and immutability guard.
CREATE TRIGGER trg_guard_publisher_order_update
BEFORE UPDATE ON publisher_orders
FOR EACH ROW
BEGIN
    IF OLD.status = 'Confirmed' AND NEW.status <> 'Confirmed' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Confirmed publisher orders cannot be reverted to Pending';
    END IF;

    IF OLD.status = 'Confirmed'
       AND (NEW.isbn <> OLD.isbn OR NEW.quantity <> OLD.quantity) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Confirmed publisher orders cannot be modified';
    END IF;
END$$

CREATE TRIGGER trg_confirm_publisher_order
AFTER UPDATE ON publisher_orders
FOR EACH ROW
BEGIN
    IF OLD.status = 'Pending' AND NEW.status = 'Confirmed' THEN
        UPDATE books
        SET stock_qty = stock_qty + NEW.quantity
        WHERE isbn = NEW.isbn;
    END IF;
END$$

DELIMITER ;