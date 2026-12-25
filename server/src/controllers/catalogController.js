import { pool } from '../config/db.js';

const ALLOWED_CATEGORIES = [
  'Science',
  'Art',
  'Religion',
  'History',
  'Geography',
];

function badRequest(res, message, fields = undefined) {
  return res.status(400).json({
    error: message,
    ...(fields ? { fields } : {}),
  });
}

function normalizeAuthors(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(
    value.map((name) => String(name).trim()).filter(Boolean)
  )];
}

function isDuplicate(error) {
  return error.code === 'ER_DUP_ENTRY';
}

function sendDatabaseError(res, error, fallback) {
  if (isDuplicate(error)) {
    return res.status(409).json({
      error: 'A record with one of these unique values already exists.',
    });
  }

  if (error.sqlState === '45000' || error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: error.message });
  }

  console.error(fallback, error);
  return res.status(500).json({ error: fallback });
}

export async function listPublishers(_req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT publisher_id, name, publisher_address, phone
       FROM publishers ORDER BY name`
    );
    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load publishers.');
  }
}

export async function createPublisher(req, res) {
  const { name, publisher_address, phone } = req.body;

  if (
    typeof name !== 'string' || !name.trim() ||
    typeof publisher_address !== 'string' || !publisher_address.trim() ||
    typeof phone !== 'string' || !phone.trim()
  ) {
    return badRequest(res, 'Name, address, and phone are required.', {
      name: 'Required',
      publisher_address: 'Required',
      phone: 'Required',
    });
  }

  try {
    const [result] = await pool.execute(
      `INSERT INTO publishers (name, publisher_address, phone)
       VALUES (?, ?, ?)`,
      [name.trim(), publisher_address.trim(), phone.trim()]
    );

    const [rows] = await pool.execute(
      `SELECT publisher_id, name, publisher_address, phone
       FROM publishers WHERE publisher_id = ?`,
      [result.insertId]
    );
    return res.status(201).json(rows[0]);
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not create publisher.');
  }
}

export async function listAuthors(_req, res) {
  try {
    const [rows] = await pool.execute(
      'SELECT author_id, name FROM authors ORDER BY name'
    );
    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load authors.');
  }
}

export async function listBooks(req, res) {
  const { q, isbn, title, category, author, publisher } = req.query;
  const conditions = [];
  const values = [];

  if (q && String(q).trim()) {
    const pattern = `%${String(q).trim()}%`;
    conditions.push(`(
      b.isbn LIKE ?
      OR b.title LIKE ?
      OR b.category LIKE ?
      OR p.name LIKE ?
      OR EXISTS (
        SELECT 1 FROM book_authors ba2
        JOIN authors a2 ON a2.author_id = ba2.author_id
        WHERE ba2.isbn = b.isbn AND a2.name LIKE ?
      )
    )`);
    values.push(pattern, pattern, pattern, pattern, pattern);
  }
  if (isbn && String(isbn).trim()) {
    conditions.push('b.isbn LIKE ?');
    values.push(`%${String(isbn).trim()}%`);
  }
  if (title && String(title).trim()) {
    conditions.push('b.title LIKE ?');
    values.push(`%${String(title).trim()}%`);
  }
  if (category && String(category).trim()) {
    if (!ALLOWED_CATEGORIES.includes(String(category))) {
      return badRequest(res, 'Invalid book category.');
    }
    conditions.push('b.category = ?');
    values.push(String(category));
  }
  if (author && String(author).trim()) {
    conditions.push(`EXISTS (
      SELECT 1 FROM book_authors ba
      JOIN authors a ON a.author_id = ba.author_id
      WHERE ba.isbn = b.isbn AND a.name LIKE ?
    )`);
    values.push(`%${String(author).trim()}%`);
  }
  if (publisher && String(publisher).trim()) {
    const trimmedPublisher = String(publisher).trim();
    conditions.push('(p.name LIKE ? OR CAST(p.publisher_id AS CHAR) = ?)');
    values.push(`%${trimmedPublisher}%`, trimmedPublisher);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [rows] = await pool.execute(
      `SELECT
          b.isbn, b.title, b.category, b.publication_year,
          b.publisher_id, p.name AS publisher_name,
          p.publisher_address, b.price, b.stock_qty, b.threshold,
          b.cover_image_url,
          (b.stock_qty > 0) AS available,
          COALESCE(GROUP_CONCAT(DISTINCT a.name ORDER BY a.name SEPARATOR ', '), '') AS authors
       FROM books b
       JOIN publishers p ON p.publisher_id = b.publisher_id
       LEFT JOIN book_authors ba ON ba.isbn = b.isbn
       LEFT JOIN authors a ON a.author_id = ba.author_id
       ${where}
       GROUP BY b.isbn, b.title, b.category, b.publication_year,
                b.publisher_id, p.name, p.publisher_address,
                b.price, b.stock_qty, b.threshold, b.cover_image_url
       ORDER BY b.title`,
      values
    );

    return res.json(rows.map((book) => ({
      ...book,
      available: Boolean(book.available),
      authors: book.authors ? book.authors.split(', ') : [],
    })));
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not search books.');
  }
}

export async function getBook(req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT b.isbn, b.title, b.category, b.publication_year,
              b.publisher_id, p.name AS publisher_name,
              p.publisher_address, b.price, b.stock_qty, b.threshold,
              b.cover_image_url
       FROM books b
       JOIN publishers p ON p.publisher_id = b.publisher_id
       WHERE b.isbn = ?`,
      [req.params.isbn]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const [authors] = await pool.execute(
      `SELECT a.author_id, a.name
       FROM authors a
       JOIN book_authors ba ON ba.author_id = a.author_id
       WHERE ba.isbn = ?
       ORDER BY a.name`,
      [req.params.isbn]
    );

    return res.json({ ...rows[0], authors: authors.map((a) => a.name) });
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load book.');
  }
}

function parseStrictNumber(value) {
  if (value === null || value === undefined || typeof value === 'boolean') {
    return Number.NaN;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return Number.NaN;
  }
  return Number(value);
}

function validateCoverImageUrl(value) {
  if (value === undefined || value === null) {
    return { value: null, error: null };
  }
  if (typeof value !== 'string') {
    return { value: null, error: 'Cover image URL must be a string.' };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { value: null, error: null };
  }
  if (trimmed.length > 500) {
    return { value: null, error: 'Cover image URL must be 500 characters or fewer.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { value: null, error: 'Cover image URL must start with http:// or https://.' };
    }
    return { value: trimmed, error: null };
  } catch {
    return { value: null, error: 'Enter a valid http:// or https:// image URL.' };
  }
}

function validateBook(body, { requireStock = true } = {}) {
  const fields = {};
  const isbn = String(body.isbn ?? '').trim();
  const title = String(body.title ?? '').trim();
  const category = String(body.category ?? '');
  const authors = normalizeAuthors(body.authors);
  const publisherId = parseStrictNumber(body.publisher_id);
  const publicationYear = parseStrictNumber(body.publication_year);
  const price = parseStrictNumber(body.price);
  const stockQty = parseStrictNumber(body.stock_qty);
  const threshold = parseStrictNumber(body.threshold);
  const hasCoverImageUrl = Object.prototype.hasOwnProperty.call(body, 'cover_image_url');
  const { value: coverImageUrl, error: coverImageError } = validateCoverImageUrl(
    body.cover_image_url
  );

  if (!isbn) fields.isbn = 'ISBN is required.';
  if (!title) fields.title = 'Title is required.';
  if (!ALLOWED_CATEGORIES.includes(category)) fields.category = 'Choose a valid category.';
  if (!Number.isInteger(publicationYear) || publicationYear < 1 || publicationYear > 32767) {
    fields.publication_year = 'Enter a valid publication year.';
  }
  if (!Number.isInteger(publisherId) || publisherId < 1) fields.publisher_id = 'Choose a publisher.';
  if (!Number.isFinite(price) || price <= 0) fields.price = 'Price must be greater than zero.';
  if (requireStock && (!Number.isInteger(stockQty) || stockQty < 0)) {
    fields.stock_qty = 'Stock must be zero or greater.';
  }
  if (!Number.isInteger(threshold) || threshold < 0) fields.threshold = 'Threshold must be zero or greater.';
  if (authors.length === 0) fields.authors = 'Add at least one author.';
  if (coverImageError) fields.cover_image_url = coverImageError;

  return {
    fields,
    book: {
      isbn, title, category, authors, publisherId,
      publicationYear, price, stockQty, threshold,
      coverImageUrl, hasCoverImageUrl,
    },
  };
}

async function replaceBookAuthors(connection, isbn, authors) {
  for (const authorName of authors) {
    await connection.execute(
      `INSERT INTO authors (name) VALUES (?)
       ON DUPLICATE KEY UPDATE author_id = LAST_INSERT_ID(author_id)`,
      [authorName]
    );
    const [authorRows] = await connection.execute(
      'SELECT author_id FROM authors WHERE name = ?',
      [authorName]
    );
    await connection.execute(
      'INSERT IGNORE INTO book_authors (isbn, author_id) VALUES (?, ?)',
      [isbn, authorRows[0].author_id]
    );
  }
}

export async function createBook(req, res) {
  const { fields, book } = validateBook(req.body);
  if (Object.keys(fields).length) return badRequest(res, 'Please correct the book details.', fields);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [publishers] = await connection.execute(
      'SELECT publisher_id FROM publishers WHERE publisher_id = ?',
      [book.publisherId]
    );
    if (!publishers.length) {
      await connection.rollback();
      return badRequest(res, 'Selected publisher does not exist.', {
        publisher_id: 'Choose an existing publisher.',
      });
    }

    await connection.execute(
      `INSERT INTO books
       (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold, cover_image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        book.isbn, book.title, book.category, book.publicationYear,
        book.publisherId, book.price, book.stockQty, book.threshold,
        book.coverImageUrl,
      ]
    );

    await replaceBookAuthors(connection, book.isbn, book.authors);
    await connection.commit();
    return res.status(201).json({ message: 'Book created successfully.', isbn: book.isbn });
  } catch (error) {
    await connection.rollback();
    return sendDatabaseError(res, error, 'Could not create book.');
  } finally {
    connection.release();
  }
}

export async function updateBook(req, res) {
  const payload = { ...req.body, isbn: req.params.isbn };
  const { fields, book } = validateBook(payload, { requireStock: false });
  if (Object.keys(fields).length) return badRequest(res, 'Please correct the book details.', fields);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      'SELECT isbn FROM books WHERE isbn = ? FOR UPDATE',
      [req.params.isbn]
    );
    if (!existing.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Book not found.' });
    }

    const [publishers] = await connection.execute(
      'SELECT publisher_id FROM publishers WHERE publisher_id = ?',
      [book.publisherId]
    );
    if (!publishers.length) {
      await connection.rollback();
      return badRequest(res, 'Selected publisher does not exist.');
    }

    if (book.hasCoverImageUrl) {
      await connection.execute(
        `UPDATE books
         SET title = ?, category = ?, publication_year = ?, publisher_id = ?,
             price = ?, threshold = ?, cover_image_url = ?
         WHERE isbn = ?`,
        [
          book.title, book.category, book.publicationYear,
          book.publisherId, book.price, book.threshold,
          book.coverImageUrl, req.params.isbn,
        ]
      );
    } else {
      await connection.execute(
        `UPDATE books
         SET title = ?, category = ?, publication_year = ?, publisher_id = ?,
             price = ?, threshold = ?
         WHERE isbn = ?`,
        [
          book.title, book.category, book.publicationYear,
          book.publisherId, book.price, book.threshold, req.params.isbn,
        ]
      );
    }

    await connection.execute('DELETE FROM book_authors WHERE isbn = ?', [req.params.isbn]);
    await replaceBookAuthors(connection, req.params.isbn, book.authors);

    await connection.commit();
    return res.json({ message: 'Book updated successfully.' });
  } catch (error) {
    await connection.rollback();
    return sendDatabaseError(res, error, 'Could not update book.');
  } finally {
    connection.release();
  }
}

export async function updateBookStock(req, res) {
  const stockQty = parseStrictNumber(req.body?.stock_qty);
  if (!Number.isInteger(stockQty) || stockQty < 0) {
    return badRequest(res, 'Stock quantity must be a non-negative integer.', {
      stock_qty: 'Enter zero or a positive whole number.',
    });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      'SELECT isbn, stock_qty, threshold FROM books WHERE isbn = ? FOR UPDATE',
      [req.params.isbn]
    );
    if (!existing.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Book not found.' });
    }

    const [[beforeOrders]] = await connection.execute(
      'SELECT COUNT(*) AS count FROM publisher_orders WHERE isbn = ?',
      [req.params.isbn]
    );

    await connection.execute(
      'UPDATE books SET stock_qty = ? WHERE isbn = ?',
      [stockQty, req.params.isbn]
    );

    const [[afterOrders]] = await connection.execute(
      'SELECT COUNT(*) AS count FROM publisher_orders WHERE isbn = ?',
      [req.params.isbn]
    );

    await connection.commit();
    const replenishmentTriggered = afterOrders.count > beforeOrders.count;

    return res.json({
      message: replenishmentTriggered
        ? 'Stock updated. Automatic replenishment order created (+50 copies).'
        : 'Stock updated successfully.',
      isbn: req.params.isbn,
      stock_qty: stockQty,
      threshold: existing[0].threshold,
      replenishment_triggered: replenishmentTriggered,
    });
  } catch (error) {
    await connection.rollback();
    return sendDatabaseError(res, error, 'Could not update stock.');
  } finally {
    connection.release();
  }
}
