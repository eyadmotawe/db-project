import { pool } from '../config/db.js';
import {
  SAFE_USER_COLUMNS,
  USER_FIELD_LIMITS,
  hashPassword,
  mapDuplicateUserError,
  signToken,
  toSafeUser,
  validatePassword,
  validateTextField,
  verifyPassword,
} from '../utils/auth.js';

const EDITABLE_TEXT_FIELDS = [
  'username',
  'email',
  'first_name',
  'last_name',
  'shipping_address',
  'phone',
];

export async function getProfile(req, res) {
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

export async function updateProfile(req, res) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};

  const updates = [];
  const params = [];
  const fieldErrors = {};

  for (const field of EDITABLE_TEXT_FIELDS) {
    if (body[field] !== undefined) {
      const error = validateTextField(field, body[field], USER_FIELD_LIMITS[field]);
      if (error) {
        fieldErrors[field] = error;
      } else {
        const value =
          field === 'email' ? body[field].trim().toLowerCase() : body[field].trim();
        updates.push(`${field} = ?`);
        params.push(value);
      }
    }
  }

  const wantsPasswordChange =
    body.new_password !== undefined && body.new_password !== '';
  const providedCurrentPassword =
    body.current_password !== undefined && body.current_password !== '';

  if (providedCurrentPassword && !wantsPasswordChange) {
    fieldErrors.new_password =
      'New password is required when current password is provided';
  }

  if (wantsPasswordChange) {
    if (!providedCurrentPassword || typeof body.current_password !== 'string') {
      fieldErrors.current_password =
        'Current password is required to change password';
    }

    const newPasswordError = validatePassword(body.new_password, 'new_password');
    if (newPasswordError) {
      fieldErrors.new_password = newPasswordError;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    return res.status(400).json({ error: firstError, fields: fieldErrors });
  }

  if (updates.length === 0 && !wantsPasswordChange) {
    return res.status(400).json({ error: 'No valid fields provided to update' });
  }

  const [existingRows] = await pool.execute(
    `SELECT ${SAFE_USER_COLUMNS}, password_hash
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [req.user.user_id]
  );

  const existingUser = existingRows[0];
  if (!existingUser) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (wantsPasswordChange) {
    const matchesCurrent = await verifyPassword(
      body.current_password,
      existingUser.password_hash
    );
    if (!matchesCurrent) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    const newHash = await hashPassword(body.new_password);
    updates.push('password_hash = ?');
    params.push(newHash);
  }

  params.push(req.user.user_id);

  try {
    await pool.execute(
      `UPDATE users
       SET ${updates.join(', ')}
       WHERE user_id = ?`,
      params
    );
  } catch (err) {
    const duplicateMessage = mapDuplicateUserError(err);
    if (duplicateMessage) {
      return res.status(409).json({ error: duplicateMessage });
    }
    throw err;
  }

  const [updatedRows] = await pool.execute(
    `SELECT ${SAFE_USER_COLUMNS}
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [req.user.user_id]
  );

  const user = toSafeUser(updatedRows[0]);
  const token = signToken(user);

  return res.json({ user, token });
}
