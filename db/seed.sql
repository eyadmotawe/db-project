-- Seed data for development and testing
-- Run after schema.sql and triggers.sql.
-- Idempotent: safe to re-run against an existing database.

-- Default Admin Account (username: admin / email: admin@bookbase.com / password: admin123)
INSERT IGNORE INTO users
  (email, username, password_hash, role, first_name, last_name, shipping_address, phone)
VALUES
  (
    'admin@bookbase.com',
    'admin',
    '$2b$10$9EeSkCXIM15P3RlvvB0JF.tEAJYNNzQs7u/fS6aPx0SUf2rBXJdRG',
    'admin',
    'Store',
    'Admin',
    'BookBase HQ, Alexandria',
    '+20 100 000 0001'
  );

-- Publishers
INSERT IGNORE INTO publishers (name, publisher_address, phone) VALUES
  ('Bantam Books', '1745 Broadway, New York, NY 10019', '+1-212-782-9000'),
  ('Penguin Random House', '1745 Broadway, New York, NY 10019', '+1-212-782-9100'),
  ('MIT Press', '255 Main Street, Cambridge, MA 02142', '+1-617-253-5646'),
  ('Phaidon Press', '2 Cooper Square, New York, NY 10003', '+1-212-652-5400'),
  ('Thames & Hudson', '181A High Holborn, London WC1V 7QX', '+44-20-7845-5000'),
  ('HarperOne', '195 Broadway, New York, NY 10007', '+1-212-207-7000'),
  ('Oxford University Press', 'Great Clarendon Street, Oxford OX2 6DP', '+44-1865-556767'),
  ('Scribner', '1230 Avenue of the Americas, New York, NY 10020', '+1-212-698-7000'),
  ('W. W. Norton & Company', '500 Fifth Avenue, New York, NY 10110', '+1-212-354-5500');

-- Authors
INSERT IGNORE INTO authors (name) VALUES
  ('Stephen Hawking'),
  ('Carl Sagan'),
  ('Thomas H. Cormen'),
  ('Charles E. Leiserson'),
  ('Ronald L. Rivest'),
  ('Clifford Stein'),
  ('E. H. Gombrich'),
  ('John Berger'),
  ('Kenneth Frampton'),
  ('Karen Armstrong'),
  ('Huston Smith'),
  ('M. A. S. Abdel Haleem'),
  ('Yuval Noah Harari'),
  ('Peter Frankopan'),
  ('Albert Hourani'),
  ('Malise Ruthven'),
  ('Tim Marshall'),
  ('Jared Diamond'),
  ('Joseph Holden'),
  ('Tim Burt');

-- Books (3 per category, including multi-author and out-of-stock examples)
INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0553380163', 'A Brief History of Time', 'Science', 1988, p.publisher_id, 18.99, 24, 8, 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Bantam Books';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0345539434', 'Cosmos', 'Science', 1980, p.publisher_id, 21.50, 16, 6, 'https://covers.openlibrary.org/b/isbn/9780345539434-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Penguin Random House';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0262046305', 'Introduction to Algorithms', 'Science', 2022, p.publisher_id, 95.00, 12, 5, 'https://covers.openlibrary.org/b/isbn/9780262046305-L.jpg?default=false'
FROM publishers p WHERE p.name = 'MIT Press';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0714832470', 'The Story of Art', 'Art', 1995, p.publisher_id, 49.95, 14, 5, 'https://covers.openlibrary.org/b/isbn/9780714832470-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Phaidon Press';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0140135152', 'Ways of Seeing', 'Art', 1972, p.publisher_id, 15.50, 0, 5, 'https://covers.openlibrary.org/b/isbn/9780140135152-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Penguin Random House';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0500203781', 'World of Art: Modern Architecture', 'Art', 2020, p.publisher_id, 34.00, 9, 4, 'https://covers.openlibrary.org/b/isbn/9780500203781-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Thames & Hudson';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0345384560', 'A History of God', 'Religion', 1993, p.publisher_id, 19.00, 18, 5, 'https://covers.openlibrary.org/b/isbn/9780345384560-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Penguin Random House';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0061660184', 'The World''s Religions', 'Religion', 2009, p.publisher_id, 22.99, 11, 5, 'https://covers.openlibrary.org/b/isbn/9780061660184-L.jpg?default=false'
FROM publishers p WHERE p.name = 'HarperOne';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0199535958', 'The Qur''an: A New Translation', 'Religion', 2008, p.publisher_id, 16.75, 30, 10, 'https://covers.openlibrary.org/b/isbn/9780199535958-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Oxford University Press';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0062316097', 'Sapiens: A Brief History of Humankind', 'History', 2015, p.publisher_id, 24.99, 28, 10, 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg?default=false'
FROM publishers p WHERE p.name = 'HarperOne';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0143111382', 'The Silk Roads: A New History of the World', 'History', 2016, p.publisher_id, 23.50, 7, 5, 'https://covers.openlibrary.org/b/isbn/9780143111382-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Penguin Random House';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0195070200', 'A History of the Arab Peoples', 'History', 2002, p.publisher_id, 29.95, 0, 4, 'https://covers.openlibrary.org/b/isbn/9780195070200-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Oxford University Press';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-1501121470', 'Prisoners of Geography', 'Geography', 2015, p.publisher_id, 17.99, 20, 6, 'https://covers.openlibrary.org/b/isbn/9781501121470-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Scribner';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0393317558', 'Guns, Germs, and Steel', 'Geography', 1999, p.publisher_id, 20.95, 15, 5, 'https://covers.openlibrary.org/b/isbn/9780393317558-L.jpg?default=false'
FROM publishers p WHERE p.name = 'W. W. Norton & Company';

INSERT IGNORE INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
SELECT '978-0199680856', 'Physical Geography: A Very Short Introduction', 'Geography', 2014, p.publisher_id, 12.95, 22, 8, 'https://covers.openlibrary.org/b/isbn/9780199680856-L.jpg?default=false'
FROM publishers p WHERE p.name = 'Oxford University Press';

-- Backfill cover URLs for already-seeded books after schema upgrades (preserves custom URLs)
UPDATE books
SET cover_image_url = CONCAT('https://covers.openlibrary.org/b/isbn/', REPLACE(isbn, '-', ''), '-L.jpg?default=false')
WHERE cover_image_url IS NULL
  AND isbn IN (
    '978-0553380163', '978-0345539434', '978-0262046305',
    '978-0714832470', '978-0140135152', '978-0500203781',
    '978-0345384560', '978-0061660184', '978-0199535958',
    '978-0062316097', '978-0143111382', '978-0195070200',
    '978-1501121470', '978-0393317558', '978-0199680856'
  );

-- Book-Author links
INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0553380163', author_id FROM authors WHERE name = 'Stephen Hawking';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0345539434', author_id FROM authors WHERE name = 'Carl Sagan';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0262046305', author_id FROM authors WHERE name IN (
  'Thomas H. Cormen', 'Charles E. Leiserson', 'Ronald L. Rivest', 'Clifford Stein'
);

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0714832470', author_id FROM authors WHERE name = 'E. H. Gombrich';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0140135152', author_id FROM authors WHERE name = 'John Berger';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0500203781', author_id FROM authors WHERE name = 'Kenneth Frampton';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0345384560', author_id FROM authors WHERE name = 'Karen Armstrong';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0061660184', author_id FROM authors WHERE name = 'Huston Smith';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0199535958', author_id FROM authors WHERE name = 'M. A. S. Abdel Haleem';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0062316097', author_id FROM authors WHERE name = 'Yuval Noah Harari';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0143111382', author_id FROM authors WHERE name = 'Peter Frankopan';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0195070200', author_id FROM authors WHERE name IN ('Albert Hourani', 'Malise Ruthven');

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-1501121470', author_id FROM authors WHERE name = 'Tim Marshall';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0393317558', author_id FROM authors WHERE name = 'Jared Diamond';

INSERT IGNORE INTO book_authors (isbn, author_id)
SELECT '978-0199680856', author_id FROM authors WHERE name IN ('Joseph Holden', 'Tim Burt');
