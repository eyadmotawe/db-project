const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const NAME_REGEX = /^[\p{L}][\p{L}\s'-]*$/u;
const PHONE_REGEX = /^\+?[\d\s()-]+$/;

const FIELD_LIMITS = {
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

export function validateTextField(name, value) {
  const label = FIELD_LABELS[name] || name;
  const maxLength = FIELD_LIMITS[name];

  if (typeof value !== 'string' || value.trim().length === 0) {
    return `${label} is required`;
  }

  const trimmed = value.trim();
  if (maxLength && trimmed.length > maxLength) {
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

export function validateSignupForm(form) {
  const errors = {};
  const textFields = [
    'first_name',
    'last_name',
    'username',
    'email',
    'phone',
    'shipping_address',
  ];

  for (const field of textFields) {
    const err = validateTextField(field, form[field]);
    if (err) {
      errors[field] = err;
    }
  }

  const passwordErr = validatePassword(form.password, 'password');
  if (passwordErr) {
    errors.password = passwordErr;
  }

  if (form.confirm_password !== form.password) {
    errors.confirm_password = 'Passwords do not match';
  }

  return errors;
}

export function validateProfileForm(form) {
  const errors = {};
  const textFields = [
    'first_name',
    'last_name',
    'username',
    'email',
    'phone',
    'shipping_address',
  ];

  for (const field of textFields) {
    const err = validateTextField(field, form[field]);
    if (err) {
      errors[field] = err;
    }
  }

  return errors;
}

export function validatePasswordChangeForm(form) {
  const errors = {};

  if (!form.current_password) {
    errors.current_password = 'Current password is required';
  }

  const newPwErr = validatePassword(form.new_password, 'new_password');
  if (newPwErr) {
    errors.new_password = newPwErr;
  }

  if (form.confirm_new_password !== form.new_password) {
    errors.confirm_new_password = 'New passwords do not match';
  }

  return errors;
}
