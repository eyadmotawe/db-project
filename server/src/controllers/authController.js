import { pool } from '../config/db.js';
import {
  SAFE_USER_COLUMNS,
  hashPassword,
  mapDuplicateUserError,
  signToken,
  toSafeUser,
  validateSignupPayload,
  verifyPassword,
} from '../utils/auth.js';

export async function signup(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const { fields, values } = validateSignupPayload(body);

  if (fields) {
    const firstError = Object.values(fields)[0];
    return res.status(400).json({ error: firstError, fields });
  }

  const passwordHash = await hashPassword(values.password);

  try {
    const [result] = await pool.execute(
      `INSERT INTO users
         (email, username, password_hash, role, first_name, last_name, shipping_address, phone)
       VALUES (?, ?, ?, 'customer', ?, ?, ?, ?)`,
      [
        values.email,
        values.username,
        passwordHash,
        values.first_name,
        values.last_name,
        values.shipping_address,
        values.phone,
      ]
    );

    const user = {
      user_id: result.insertId,
      username: values.username,
      email: values.email,
      first_name: values.first_name,
      last_name: values.last_name,
      shipping_address: values.shipping_address,
      phone: values.phone,
      role: 'customer',
    };
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    const duplicateMessage = mapDuplicateUserError(err);
    if (duplicateMessage) {
      return res.status(409).json({ error: duplicateMessage });
    }
    throw err;
  }
}

export async function login(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const identifier =
    typeof body.username === 'string'
      ? body.username.trim()
      : typeof body.email === 'string'
        ? body.email.trim()
        : '';
  const password = body.password;

  if (!identifier || typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const [rows] = await pool.execute(
    `SELECT ${SAFE_USER_COLUMNS}, password_hash
     FROM users
     WHERE username = ? OR email = ?
     LIMIT 1`,
    [identifier, identifier.toLowerCase()]
  );

  const userRow = rows[0];
  if (!userRow) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await verifyPassword(password, userRow.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const user = toSafeUser(userRow);
  const token = signToken(user);

  return res.json({ token, user });
}

export async function logout(req, res) {
  await pool.execute('DELETE FROM carts WHERE user_id = ?', [req.user.user_id]);
  return res.json({ message: 'Logged out successfully' });
}

export async function me(req, res) {
  const [rows] = await pool.execute(
    `SELECT ${SAFE_USER_COLUMNS}
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [req.user.user_id]
  );

  const userRow = rows[0];
  if (!userRow) {
    return res.status(404).json({ error: 'User not found' });
  }

  return res.json({ user: toSafeUser(userRow) });
}
