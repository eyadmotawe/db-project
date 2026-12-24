import { pool } from '../config/db.js';

const ALLOWED_CATEGORIES = [
  'Science',
  'Art',
  'Religion',
  'History',
  'Geography',
];

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function sendDatabaseError(res, error, fallback) {
  if (error.sqlState === '45000' || error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: error.message });
  }

  console.error(fallback, error);
  return res.status(500).json({ error: fallback });
}

export async function getSalesReport(req, res) {
  const startDate = String(req.query.startDate ?? '').trim();
  const endDate = String(req.query.endDate ?? '').trim();
  const fields = {};

  if (!isValidDateString(startDate)) {
    fields.startDate = 'Enter a valid start date (YYYY-MM-DD).';
  }
  if (!isValidDateString(endDate)) {
    fields.endDate = 'Enter a valid end date (YYYY-MM-DD).';
  }
  if (!fields.startDate && !fields.endDate && startDate > endDate) {
    fields.endDate = 'End date must be on or after the start date.';
  }

  if (Object.keys(fields).length) {
    return res.status(400).json({
      error: Object.values(fields)[0],
      fields,
    });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT
          COUNT(DISTINCT co.order_id) AS total_orders,
          COALESCE(SUM(coi.quantity), 0) AS total_books_sold,
          COALESCE(SUM(coi.quantity * coi.unit_price), 0) AS total_revenue
       FROM customer_orders co
       JOIN customer_order_items coi ON coi.order_id = co.order_id
       WHERE co.order_date >= ?
         AND co.order_date < DATE_ADD(?, INTERVAL 1 DAY)`,
      [startDate, endDate]
    );

    const summary = rows[0] || {};
    return res.json({
      startDate,
      endDate,
      total_orders: Number(summary.total_orders || 0),
      total_books_sold: Number(summary.total_books_sold || 0),
      total_revenue: Number(summary.total_revenue || 0),
    });
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not generate sales report.');
  }
}

export async function getTopCustomers(_req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT
          u.user_id,
          u.username,
          u.first_name,
          u.last_name,
          u.email,
          COUNT(co.order_id) AS order_count,
          COALESCE(SUM(co.total_price), 0) AS total_spent
       FROM customer_orders co
       JOIN users u ON u.user_id = co.user_id
       WHERE u.role = 'customer'
         AND co.order_date >= DATE_SUB(NOW(), INTERVAL 3 MONTH)
       GROUP BY u.user_id, u.username, u.first_name, u.last_name, u.email
       ORDER BY total_spent DESC, u.user_id ASC
       LIMIT 5`
    );

    return res.json(
      rows.map((row) => ({
        ...row,
        order_count: Number(row.order_count),
        total_spent: Number(row.total_spent),
      }))
    );
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load top customers report.');
  }
}

export async function getTopBooks(req, res) {
  const category = String(req.query.category ?? '').trim();

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({
      error: 'Choose a valid category (Science, Art, Religion, History, or Geography).',
      fields: { category: 'Invalid category.' },
    });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT
          b.isbn,
          b.title,
          b.category,
          COALESCE(SUM(coi.quantity), 0) AS total_copies_sold,
          COALESCE(SUM(coi.quantity * coi.unit_price), 0) AS total_revenue
       FROM books b
       JOIN customer_order_items coi ON coi.isbn = b.isbn
       WHERE b.category = ?
       GROUP BY b.isbn, b.title, b.category
       ORDER BY total_copies_sold DESC, total_revenue DESC, b.isbn ASC
       LIMIT 3`,
      [category]
    );

    return res.json({
      category,
      books: rows.map((row) => ({
        ...row,
        total_copies_sold: Number(row.total_copies_sold),
        total_revenue: Number(row.total_revenue),
      })),
    });
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load top books report.');
  }
}

export async function getBookOrderCount(req, res) {
  const isbn = String(req.params.isbn ?? '').trim();
  if (!isbn) {
    return res.status(400).json({ error: 'ISBN is required.' });
  }

  try {
    const [bookRows] = await pool.execute(
      'SELECT isbn, title FROM books WHERE isbn = ?',
      [isbn]
    );

    if (!bookRows.length) {
      return res.status(404).json({ error: 'Book not found.' });
    }

    const [statsRows] = await pool.execute(
      `SELECT
          COUNT(*) AS total_orders,
          COUNT(CASE WHEN status = 'Pending' THEN 1 END) AS pending_orders,
          COUNT(CASE WHEN status = 'Confirmed' THEN 1 END) AS confirmed_orders,
          COALESCE(SUM(quantity), 0) AS total_quantity_ordered
       FROM publisher_orders
       WHERE isbn = ?`,
      [isbn]
    );

    const stats = statsRows[0] || {};
    return res.json({
      isbn: bookRows[0].isbn,
      title: bookRows[0].title,
      total_orders: Number(stats.total_orders || 0),
      pending_orders: Number(stats.pending_orders || 0),
      confirmed_orders: Number(stats.confirmed_orders || 0),
      total_quantity_ordered: Number(stats.total_quantity_ordered || 0),
    });
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load book replenishment count.');
  }
}

export async function getPendingOrders(_req, res) {
  try {
    const [rows] = await pool.execute(
      `SELECT
          po.order_id,
          po.isbn,
          b.title,
          p.name AS publisher_name,
          po.quantity,
          po.order_date,
          po.status
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = b.publisher_id
       WHERE po.status = 'Pending'
       ORDER BY po.order_date ASC, po.order_id ASC`
    );

    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load pending publisher orders.');
  }
}

export async function getDashboardSummary(_req, res) {
  try {
    const [countsRows] = await pool.execute(
      `SELECT
          (SELECT COUNT(*) FROM books) AS total_books,
          (SELECT COUNT(*) FROM publishers) AS total_publishers,
          (SELECT COUNT(*) FROM users WHERE role = 'customer') AS total_customers,
          (SELECT COUNT(*) FROM books WHERE stock_qty < threshold) AS low_stock_count,
          (SELECT COUNT(*) FROM publisher_orders WHERE status = 'Pending') AS pending_orders_count,
          (SELECT COUNT(*) FROM publisher_orders WHERE status = 'Confirmed') AS confirmed_orders_count`
    );

    const [salesRows] = await pool.execute(
      `SELECT
          COUNT(DISTINCT co.order_id) AS orders_last_30_days,
          COALESCE(SUM(coi.quantity), 0) AS books_sold_last_30_days,
          COALESCE(SUM(coi.quantity * coi.unit_price), 0) AS revenue_last_30_days
       FROM customer_orders co
       JOIN customer_order_items coi ON coi.order_id = co.order_id
       WHERE co.order_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
    );

    const [lowStockBooks] = await pool.execute(
      `SELECT
          b.isbn,
          b.title,
          b.category,
          p.name AS publisher_name,
          b.stock_qty,
          b.threshold
       FROM books b
       JOIN publishers p ON p.publisher_id = b.publisher_id
       WHERE b.stock_qty < b.threshold
       ORDER BY (b.threshold - b.stock_qty) DESC, b.title ASC
       LIMIT 10`
    );

    const [recentPendingOrders] = await pool.execute(
      `SELECT
          po.order_id,
          po.isbn,
          b.title,
          p.name AS publisher_name,
          po.quantity,
          po.order_date,
          po.status
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = b.publisher_id
       WHERE po.status = 'Pending'
       ORDER BY po.order_date ASC, po.order_id ASC
       LIMIT 5`
    );

    const counts = countsRows[0] || {};
    const sales = salesRows[0] || {};

    return res.json({
      total_books: Number(counts.total_books || 0),
      total_publishers: Number(counts.total_publishers || 0),
      total_customers: Number(counts.total_customers || 0),
      low_stock_count: Number(counts.low_stock_count || 0),
      pending_orders_count: Number(counts.pending_orders_count || 0),
      confirmed_orders_count: Number(counts.confirmed_orders_count || 0),
      orders_last_30_days: Number(sales.orders_last_30_days || 0),
      books_sold_last_30_days: Number(sales.books_sold_last_30_days || 0),
      revenue_last_30_days: Number(sales.revenue_last_30_days || 0),
      low_stock_books: lowStockBooks,
      recent_pending_orders: recentPendingOrders,
    });
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load dashboard summary.');
  }
}