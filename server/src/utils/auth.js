import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const NAME_REGEX = /^[\p{L}][\p{L}\s'-]*$/u;
const PHONE_REGEX = /^\+?[\d\s()-]+$/;

export const SAFE_USER_COLUMNS =
  'user_id, username, email, first_name, last_name, shipping_address, phone, role';

export const USER_FIELD_LIMITS = {
  email: 255,
  username: 63,
  first_name: 63,
  last_name: 63,
  shipping_address: 255,
  phone: 63,
};

const FIELD_LABELS = {
  username: 'Username',
  email: 'Email',
  password: 'Password',
  new_password: 'New password',
  first_name: 'First name',
  last_name: 'Last name',
  shipping_address: 'Shipping address',
  phone: 'Phone number',
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return secret;
}

export async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

export async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signToken(user) {
  return jwt.sign(
    {
      user_id: user.user_id,
      username: user.username,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function toSafeUser(row) {
  return {
    user_id: row.user_id,
    username: row.username,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    shipping_address: row.shipping_address,
    phone: row.phone,
    role: row.role,
  };
}

export function validateTextField(name, value, maxLength = USER_FIELD_LIMITS[name]) {
  const label = FIELD_LABELS[name] || name;

  if (typeof value !== 'string' || value.trim().length === 0) {
    return `${label} is required`;
  }

  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return `${label} must be at most ${maxLength} characters`;
  }

  if (name === 'username') {
    if (trimmed.length < 3) {
      return 'Username must be at least 3 characters';
    }
    if (!USERNAME_REGEX.test(trimmed)) {
      return 'Username may only contain letters, numbers, dots, underscores, and hyphens';
    }
  } else if (name === 'email') {
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Email must be a valid email address';
    }
  } else if (name === 'first_name' || name === 'last_name') {
    if (trimmed.length < 2) {
      return `${label} must be at least 2 characters`;
    }
    if (!NAME_REGEX.test(trimmed)) {
      return `${label} may only contain letters, spaces, hyphens, and apostrophes`;
    }
  } else if (name === 'phone') {
    const digitsOnly = trimmed.replace(/\D/g, '');
    if (!PHONE_REGEX.test(trimmed) || digitsOnly.length < 7 || digitsOnly.length > 15) {
      return 'Phone number must be valid (7–15 digits)';
    }
  } else if (name === 'shipping_address') {
    if (trimmed.length < 5) {
      return 'Shipping address must be at least 5 characters';
    }
  }

  return null;
}

export function validatePassword(value, fieldName = 'password') {
  const label = FIELD_LABELS[fieldName] || fieldName;

  if (typeof value !== 'string' || value.trim().length === 0) {
    return `${label} is required`;
  }
  if (value.length < 8) {
    return `${label} must be at least 8 characters`;
  }
  if (value.length > 128) {
    return `${label} must be at most 128 characters`;
  }
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return `${label} must contain at least one letter and one number`;
  }
  return null;
}

export function validateSignupPayload(body) {
  const fields = {};
  const textFields = [
    'username',
    'email',
    'first_name',
    'last_name',
    'shipping_address',
    'phone',
  ];

  for (const field of textFields) {
    const error = validateTextField(field, body[field], USER_FIELD_LIMITS[field]);
    if (error) {
      fields[field] = error;
    }
  }

  const passwordError = validatePassword(body.password, 'password');
  if (passwordError) {
    fields.password = passwordError;
  }

  if (Object.keys(fields).length > 0) {
    return { fields, values: null };
  }

  return {
    fields: null,
    values: {
      username: body.username.trim(),
      email: body.email.trim().toLowerCase(),
      first_name: body.first_name.trim(),
      last_name: body.last_name.trim(),
      shipping_address: body.shipping_address.trim(),
      phone: body.phone.trim(),
      password: body.password,
    },
  };
}

export function mapDuplicateUserError(err) {
  if (err?.code !== 'ER_DUP_ENTRY') {
    return null;
  }
  const message = err.sqlMessage || '';
  if (/email/i.test(message)) {
    return 'Email is already registered';
  }
  if (/username/i.test(message)) {
    return 'Username is already taken';
  }
  return 'Username or email is already in use';
}
