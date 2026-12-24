-- Moneim: inventory integrity and automatic replenishment.
-- Run after db/schema.sql. Member 4 owns trg_confirm_publisher_order.

DROP TRIGGER IF EXISTS trg_prevent_negative_stock;
DROP TRIGGER IF EXISTS trg_auto_replenish;

DELIMITER $$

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

DELIMITER ;
