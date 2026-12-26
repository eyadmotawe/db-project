-- Seed data for development and testing
-- Run after schema.sql and triggers.sql.
-- Idempotent: safe to re-run against an existing database.

SET @admin_password_hash = '$2b$10$sNcFwGUnRmFB0Xj3d9EqjOopgnlpsUKh/Q/aiv3Z4/TPeJUBMytb6';
SET @customer_password_hash = '$2b$10$XHeWLOYE/Nr4X2wd0O85HOlv6XFHAsGUT/lao/t4YD9AAlEsSzMUa';

INSERT IGNORE INTO users (user_id, email, username, password_hash, role, first_name, last_name, shipping_address, phone) VALUES
  (1, 'admin@bookbase.local', 'admin', @admin_password_hash, 'admin', 'System', 'Admin', '10 El-Horreya Rd, Alexandria', '+20 100 000 0001'),
  (2, 'sara.ali@example.com', 'sara.ali', @customer_password_hash, 'customer', 'Sara', 'Ali', '24 Fouad St, Alexandria', '+20 101 111 0002'),
  (3, 'omar.hassan@example.com', 'omar.hassan', @customer_password_hash, 'customer', 'Omar', 'Hassan', '15 Stanley Bridge Rd, Alexandria', '+20 101 111 0003'),
  (4, 'mona.kamal@example.com', 'mona.kamal', @customer_password_hash, 'customer', 'Mona', 'Kamal', '8 Sporting Club St, Alexandria', '+20 101 111 0004'),
  (5, 'youssef.nabil@example.com', 'youssef.nabil', @customer_password_hash, 'customer', 'Youssef', 'Nabil', '31 Smouha Blvd, Alexandria', '+20 101 111 0005'),
  (6, 'nadia.farid@example.com', 'nadia.farid', @customer_password_hash, 'customer', 'Nadia', 'Farid', '42 Gleem Corniche, Alexandria', '+20 101 111 0006'),
  (7, 'karim.samir@example.com', 'karim.samir', @customer_password_hash, 'customer', 'Karim', 'Samir', '19 Louran St, Alexandria', '+20 101 111 0007');

INSERT IGNORE INTO publishers (publisher_id, name, publisher_address, phone) VALUES
  (1, 'O''Reilly Media', '1005 Gravenstein Hwy N, Sebastopol, CA', '+1 707 827 7000'),
  (2, 'Penguin Classics', '20 Vauxhall Bridge Rd, London', '+44 20 7139 3000'),
  (3, 'Oxford University Press', 'Great Clarendon St, Oxford', '+44 1865 556767'),
  (4, 'Dar Al-Shorouk', '8 Sibawayh Al-Masry St, Nasr City, Cairo', '+20 2 2402 3399'),
  (5, 'National Geographic Books', '1145 17th St NW, Washington, DC', '+1 800 647 5463');

INSERT IGNORE INTO authors (author_id, name) VALUES
  (1, 'Joshua Bloch'),
  (2, 'Thomas H. Cormen'),
  (3, 'Charles E. Leiserson'),
  (4, 'Ronald L. Rivest'),
  (5, 'Douglas Crockford'),
  (6, 'Robert C. Martin'),
  (7, 'E. H. Gombrich'),
  (8, 'John Berger'),
  (9, 'Salima Ikram'),
  (10, 'Huston Smith'),
  (11, 'Karen Armstrong'),
  (12, 'Majid Fakhry'),
  (13, 'Yuval Noah Harari'),
  (14, 'Peter Frankopan'),
  (15, 'Afaf Lutfi al-Sayyid Marsot'),
  (16, 'Tim Marshall'),
  (17, 'National Geographic Society');

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url) VALUES
  ('978-0-13-468599-1', 'Effective Java', 'Science', 2018, 1, 45.00, 20, 5, 'https://covers.openlibrary.org/b/isbn/9780134685991-L.jpg?default=false'),
  ('978-0-26-203384-8', 'Introduction to Algorithms', 'Science', 2022, 3, 80.00, 4, 10, 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg?default=false'),
  ('978-0-59-651774-8', 'JavaScript: The Good Parts', 'Science', 2008, 1, 30.00, 15, 5, 'https://covers.openlibrary.org/b/isbn/9780596517748-L.jpg?default=false'),
  ('978-0-13-235088-4', 'Clean Code', 'Science', 2008, 1, 40.00, 25, 8, 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg?default=false'),
  ('978-0-71-484703-0', 'The Story of Art', 'Art', 1995, 2, 55.00, 12, 5, 'https://covers.openlibrary.org/b/isbn/9780714832470-L.jpg?default=false'),
  ('978-0-50-020377-4', 'Ways of Seeing', 'Art', 1972, 2, 22.00, 18, 6, 'https://covers.openlibrary.org/b/isbn/9780140135152-L.jpg?default=false'),
  ('978-0-87-099015-1', 'Egyptian Art Through the Ages', 'Art', 2012, 4, 48.00, 3, 5, 'https://covers.openlibrary.org/b/isbn/9780870990151-L.jpg?default=false'),
  ('978-0-19-953595-8', 'The World''s Religions', 'Religion', 2009, 3, 28.00, 20, 5, 'https://covers.openlibrary.org/b/isbn/9780061660184-L.jpg?default=false'),
  ('978-0-14-044913-6', 'Comparative Theology', 'Religion', 2011, 3, 32.00, 14, 5, 'https://covers.openlibrary.org/b/isbn/9780140449136-L.jpg?default=false'),
  ('978-9-77-091234-5', 'History of Islamic Thought', 'Religion', 2004, 4, 26.00, 16, 4, NULL),
  ('978-0-06-231609-7', 'Sapiens', 'History', 2015, 2, 24.00, 30, 10, 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false'),
  ('978-0-14-311159-7', 'The Silk Roads', 'History', 2016, 2, 35.00, 11, 5, 'https://covers.openlibrary.org/b/isbn/9780143111382-L.jpg?default=false'),
  ('978-9-77-092345-6', 'Modern Egypt: A History', 'History', 2007, 4, 30.00, 2, 8, NULL),
  ('978-1-42-621740-1', 'Atlas of the World', 'Geography', 2019, 5, 60.00, 9, 4, 'https://covers.openlibrary.org/b/isbn/9781426217401-L.jpg?default=false'),
  ('978-1-42-622001-2', 'Prisoners of Geography', 'Geography', 2015, 5, 25.00, 18, 5, 'https://covers.openlibrary.org/b/isbn/9781501121470-L.jpg?default=false'),
  ('978-1-42-622112-5', 'Nile Basin Geography', 'Geography', 2020, 5, 38.00, 14, 5, NULL);

INSERT IGNORE INTO book_authors (isbn, author_id) VALUES
  ('978-0-13-468599-1', 1),
  ('978-0-26-203384-8', 2),
  ('978-0-26-203384-8', 3),
  ('978-0-26-203384-8', 4),
  ('978-0-59-651774-8', 5),
  ('978-0-13-235088-4', 6),
  ('978-0-71-484703-0', 7),
  ('978-0-50-020377-4', 8),
  ('978-0-87-099015-1', 9),
  ('978-0-19-953595-8', 10),
  ('978-0-14-044913-6', 11),
  ('978-9-77-091234-5', 12),
  ('978-0-06-231609-7', 13),
  ('978-0-14-311159-7', 14),
  ('978-9-77-092345-6', 15),
  ('978-1-42-621740-1', 17),
  ('978-1-42-622001-2', 16),
  ('978-1-42-622112-5', 17);

-- Customer orders (Order 8 is 120 days old to verify the 3-month Top 5 window)
INSERT IGNORE INTO customer_orders (order_id, user_id, order_date, total_price) VALUES
  (1, 2, DATE_SUB(NOW(), INTERVAL 10 DAY), 330.00),
  (2, 3, DATE_SUB(NOW(), INTERVAL 20 DAY), 270.00),
  (3, 4, DATE_SUB(NOW(), INTERVAL 25 DAY), 228.00),
  (4, 5, DATE_SUB(NOW(), INTERVAL 35 DAY), 182.00),
  (5, 6, DATE_SUB(NOW(), INTERVAL 45 DAY), 134.00),
  (6, 7, DATE_SUB(NOW(), INTERVAL 50 DAY), 50.00),
  (7, 2, DATE_SUB(NOW(), INTERVAL 15 DAY), 266.00),
  (8, 7, DATE_SUB(NOW(), INTERVAL 120 DAY), 400.00);

INSERT IGNORE INTO customer_order_items (order_id, isbn, quantity, unit_price) VALUES
  (1, '978-0-26-203384-8', 3, 80.00),
  (1, '978-0-13-468599-1', 2, 45.00),
  (2, '978-0-13-235088-4', 4, 40.00),
  (2, '978-0-71-484703-0', 2, 55.00),
  (3, '978-1-42-621740-1', 3, 60.00),
  (3, '978-0-06-231609-7', 2, 24.00),
  (4, '978-0-19-953595-8', 4, 28.00),
  (4, '978-0-14-311159-7', 2, 35.00),
  (5, '978-0-59-651774-8', 3, 30.00),
  (5, '978-0-50-020377-4', 2, 22.00),
  (6, '978-1-42-622001-2', 2, 25.00),
  (7, '978-0-87-099015-1', 1, 48.00),
  (7, '978-0-14-044913-6', 2, 32.00),
  (7, '978-9-77-091234-5', 1, 26.00),
  (7, '978-9-77-092345-6', 3, 30.00),
  (7, '978-1-42-622112-5', 1, 38.00),
  (8, '978-0-26-203384-8', 5, 80.00);

-- Publisher replenishment orders (fixed qty 50, matching trg_auto_replenish)
INSERT IGNORE INTO publisher_orders (order_id, isbn, quantity, order_date, status) VALUES
  (1, '978-0-26-203384-8', 50, DATE_SUB(NOW(), INTERVAL 5 DAY), 'Pending'),
  (2, '978-0-87-099015-1', 50, DATE_SUB(NOW(), INTERVAL 4 DAY), 'Pending'),
  (3, '978-9-77-092345-6', 50, DATE_SUB(NOW(), INTERVAL 2 DAY), 'Pending'),
  (4, '978-0-26-203384-8', 50, DATE_SUB(NOW(), INTERVAL 40 DAY), 'Confirmed'),
  (5, '978-0-13-468599-1', 50, DATE_SUB(NOW(), INTERVAL 60 DAY), 'Confirmed');
