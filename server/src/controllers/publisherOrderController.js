import { pool } from '../config/db.js';

const ALLOWED_STATUSES = ['Pending', 'Confirmed'];

function sendDatabaseError(res, error, fallback) {
  if (error.sqlState === '45000' || error.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({ error: error.message });
  }

  console.error(fallback, error);
  return res.status(500).json({ error: fallback });
}

export async function listPublisherOrders(req, res) {
  const rawStatus = req.query.status;
  const conditions = [];
  const params = [];

  if (rawStatus !== undefined && String(rawStatus).trim() !== '') {
    const status = String(rawStatus).trim();
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        error: "Invalid status filter. Use 'Pending' or 'Confirmed'.",
      });
    }
    conditions.push('po.status = ?');
    params.push(status);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  try {
    const [rows] = await pool.execute(
      `SELECT
          po.order_id,
          po.isbn,
          b.title,
          b.publisher_id,
          p.name AS publisher_name,
          po.quantity,
          po.order_date,
          po.status,
          b.stock_qty,
          b.threshold
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = b.publisher_id
       ${where}
       ORDER BY (po.status = 'Pending') DESC, po.order_date DESC, po.order_id DESC`,
      params
    );

    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error, 'Could not load publisher orders.');
  }
}

export async function confirmPublisherOrder(req, res) {
  const rawId = String(req.params.id ?? '').trim();
  const orderId = Number(rawId);

  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(orderId) || orderId < 1) {
    return res.status(400).json({ error: 'Invalid publisher order ID.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.execute(
      'SELECT order_id, status FROM publisher_orders WHERE order_id = ? FOR UPDATE',
      [orderId]
    );

    if (!existingRows.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Publisher order not found.' });
    }

    if (existingRows[0].status === 'Confirmed') {
      await connection.rollback();
      return res.status(409).json({ error: 'Publisher order is already confirmed.' });
    }

    await connection.execute(
      `UPDATE publisher_orders
       SET status = 'Confirmed'
       WHERE order_id = ? AND status = 'Pending'`,
      [orderId]
    );

    const [updatedRows] = await connection.execute(
      `SELECT
          po.order_id,
          po.isbn,
          b.title,
          b.publisher_id,
          p.name AS publisher_name,
          po.quantity,
          po.order_date,
          po.status,
          b.stock_qty,
          b.threshold
       FROM publisher_orders po
       JOIN books b ON b.isbn = po.isbn
       JOIN publishers p ON p.publisher_id = b.publisher_id
       WHERE po.order_id = ?`,
      [orderId]
    );

    await connection.commit();
    return res.json({
      message: 'Publisher order confirmed and stock updated.',
      order: updatedRows[0],
    });
  } catch (error) {
    await connection.rollback();
    return sendDatabaseError(res, error, 'Could not confirm publisher order.');
  } finally {
    connection.release();
  }
}