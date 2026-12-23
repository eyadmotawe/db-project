import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import {
  requireAdmin,
  requireAuth,
  requireCustomer,
} from '../src/middleware/auth.js';
import { hashPassword } from '../src/utils/auth.js';

const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const customerEmail = `cust_${suffix}@example.com`;
const customerUsername = `cust_${suffix}`;
const secondEmail = `cust2_${suffix}@example.com`;
const secondUsername = `cust2_${suffix}`;
const adminEmail = `admin_${suffix}@example.com`;
const adminUsername = `admin_${suffix}`;
const testPublisherName = `Test Publisher ${suffix}`;
const testIsbn = `978000${String(Date.now()).slice(-7)}`;

let server;
let baseUrl;
let rbacServer;
let rbacBaseUrl;

const createdUserIds = [];
let createdPublisherId = null;

async function api(path, { method = 'GET', token, body } = {}, rootUrl = baseUrl) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${rootUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });

  const rbacApp = express();
  rbacApp.get('/admin-only', requireAuth, requireAdmin, (req, res) => {
    res.json({ ok: true, user: req.user });
  });
  rbacApp.get('/customer-only', requireAuth, requireCustomer, (req, res) => {
    res.json({ ok: true, user: req.user });
  });

  await new Promise((resolve) => {
    rbacServer = rbacApp.listen(0, '127.0.0.1', () => {
      const { port } = rbacServer.address();
      rbacBaseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  try {
    if (createdUserIds.length > 0) {
      const placeholders = createdUserIds.map(() => '?').join(', ');
      await pool.execute(
        `DELETE FROM carts WHERE user_id IN (${placeholders})`,
        createdUserIds
      );
    }
    await pool.execute('DELETE FROM books WHERE isbn = ?', [testIsbn]);
    if (createdPublisherId !== null) {
      await pool.execute('DELETE FROM publishers WHERE publisher_id = ?', [
        createdPublisherId,
      ]);
    }
    if (createdUserIds.length > 0) {
      const placeholders = createdUserIds.map(() => '?').join(', ');
      await pool.execute(
        `DELETE FROM users WHERE user_id IN (${placeholders})`,
        createdUserIds
      );
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => rbacServer.close(resolve));
    await pool.end();
  }
});

describe('Member 1 — Auth, RBAC & Profile API', () => {
  let customerToken;
  let customerId;
  let adminToken;

  it('POST /api/auth/signup creates a customer, forces role=customer, and omits password_hash', async () => {
    const res = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: customerUsername,
        password: 'password123',
        first_name: 'Jane',
        last_name: 'Doe',
        email: customerEmail,
        phone: '01012345678',
        shipping_address: '123 Corniche Rd, Alexandria',
        role: 'admin',
      },
    });

    assert.equal(res.status, 201);
    assert.ok(res.data.token);
    assert.equal(res.data.user.username, customerUsername);
    assert.equal(res.data.user.email, customerEmail);
    assert.equal(res.data.user.role, 'customer');
    assert.equal(res.data.user.password_hash, undefined);

    customerToken = res.data.token;
    customerId = res.data.user.user_id;
    createdUserIds.push(customerId);
  });

  it('POST /api/auth/signup validates all register fields and returns per-field errors', async () => {
    const invalidAll = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: 'a b',
        email: 'not-an-email',
        password: 'weak',
        first_name: 'J1',
        last_name: 'D',
        phone: '123abc',
        shipping_address: '123',
      },
    });

    assert.equal(invalidAll.status, 400);
    assert.ok(invalidAll.data.error);
    assert.ok(invalidAll.data.fields.username);
    assert.ok(invalidAll.data.fields.email);
    assert.ok(invalidAll.data.fields.password);
    assert.ok(invalidAll.data.fields.first_name);
    assert.ok(invalidAll.data.fields.last_name);
    assert.ok(invalidAll.data.fields.phone);
    assert.ok(invalidAll.data.fields.shipping_address);

    const noNumberPassword = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: `valid_${suffix}`,
        email: `valid_${suffix}@example.com`,
        password: 'onlyletters',
        first_name: 'Jane',
        last_name: 'Doe',
        phone: '+20 101 234 5678',
        shipping_address: '123 Main St, Alexandria',
      },
    });
    assert.equal(noNumberPassword.status, 400);
    assert.ok(noNumberPassword.data.fields.password);
  });

  it('POST /api/auth/signup rejects invalid payloads and duplicate username/email', async () => {
    const missing = await api('/api/auth/signup', {
      method: 'POST',
      body: { username: 'incomplete' },
    });
    assert.equal(missing.status, 400);

    const dupEmail = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: `other_${suffix}`,
        password: 'password123',
        first_name: 'Other',
        last_name: 'User',
        email: customerEmail,
        phone: '01000000000',
        shipping_address: '456 Street',
      },
    });
    assert.equal(dupEmail.status, 409);

    const dupUsername = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: customerUsername,
        password: 'password123',
        first_name: 'Other',
        last_name: 'User',
        email: `other_${suffix}@example.com`,
        phone: '01000000000',
        shipping_address: '456 Street',
      },
    });
    assert.equal(dupUsername.status, 409);
  });

  it('POST /api/auth/login authenticates valid users and rejects bad credentials', async () => {
    const okByUsername = await api('/api/auth/login', {
      method: 'POST',
      body: { username: customerUsername, password: 'password123' },
    });
    assert.equal(okByUsername.status, 200);
    assert.ok(okByUsername.data.token);
    assert.equal(okByUsername.data.user.password_hash, undefined);

    const okByEmail = await api('/api/auth/login', {
      method: 'POST',
      body: { username: customerEmail, password: 'password123' },
    });
    assert.equal(okByEmail.status, 200);

    const wrongPw = await api('/api/auth/login', {
      method: 'POST',
      body: { username: customerUsername, password: 'wrongpassword' },
    });
    assert.equal(wrongPw.status, 401);

    const unknown = await api('/api/auth/login', {
      method: 'POST',
      body: { username: `ghost_${suffix}`, password: 'password123' },
    });
    assert.equal(unknown.status, 401);
  });

  it('GET /api/auth/me and GET /api/profile require valid JWT and return safe user', async () => {
    const noAuth = await api('/api/auth/me');
    assert.equal(noAuth.status, 401);

    const badAuth = await api('/api/profile', { token: 'not.a.valid.jwt' });
    assert.equal(badAuth.status, 401);

    const meRes = await api('/api/auth/me', { token: customerToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.user_id, customerId);
    assert.equal(meRes.data.user.password_hash, undefined);

    const profileRes = await api('/api/profile', { token: customerToken });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.data.user.first_name, 'Jane');
  });

  it('PUT /api/profile updates personal info, ignores role, and validates password changes', async () => {
    const secondSignup = await api('/api/auth/signup', {
      method: 'POST',
      body: {
        username: secondUsername,
        password: 'password123',
        first_name: 'Second',
        last_name: 'User',
        email: secondEmail,
        phone: '01099999999',
        shipping_address: '789 Ave',
      },
    });
    assert.equal(secondSignup.status, 201);
    createdUserIds.push(secondSignup.data.user.user_id);

    const roleOnly = await api('/api/profile', {
      method: 'PUT',
      token: customerToken,
      body: { role: 'admin' },
    });
    assert.equal(roleOnly.status, 400);

    const dupEmailUpdate = await api('/api/profile', {
      method: 'PUT',
      token: customerToken,
      body: { email: secondEmail },
    });
    assert.equal(dupEmailUpdate.status, 409);

    const wrongCurrentPw = await api('/api/profile', {
      method: 'PUT',
      token: customerToken,
      body: {
        current_password: 'wrongpassword',
        new_password: 'newpassword123',
      },
    });
    assert.equal(wrongCurrentPw.status, 400);

    const updated = await api('/api/profile', {
      method: 'PUT',
      token: customerToken,
      body: {
        first_name: 'Janet',
        shipping_address: '999 Updated St, Alexandria',
        role: 'admin',
        current_password: 'password123',
        new_password: 'newpassword456',
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.user.first_name, 'Janet');
    assert.equal(updated.data.user.shipping_address, '999 Updated St, Alexandria');
    assert.equal(updated.data.user.role, 'customer');
    assert.ok(updated.data.token);
    customerToken = updated.data.token;

    const oldPwLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { username: customerUsername, password: 'password123' },
    });
    assert.equal(oldPwLogin.status, 401);

    const newPwLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { username: customerUsername, password: 'newpassword456' },
    });
    assert.equal(newPwLogin.status, 200);
  });

  it('RBAC middleware enforces admin vs customer roles', async () => {
    const adminHash = await hashPassword('adminpass123');
    const [adminInsert] = await pool.execute(
      `INSERT INTO users
         (email, username, password_hash, role, first_name, last_name, shipping_address, phone)
       VALUES (?, ?, ?, 'admin', 'Admin', 'User', 'HQ', '01000000001')`,
      [adminEmail, adminUsername, adminHash]
    );
    createdUserIds.push(adminInsert.insertId);

    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { username: adminUsername, password: 'adminpass123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminToken = adminLogin.data.token;

    const custToAdmin = await api('/admin-only', { token: customerToken }, rbacBaseUrl);
    assert.equal(custToAdmin.status, 403);

    const adminToAdmin = await api('/admin-only', { token: adminToken }, rbacBaseUrl);
    assert.equal(adminToAdmin.status, 200);

    const custToCust = await api('/customer-only', { token: customerToken }, rbacBaseUrl);
    assert.equal(custToCust.status, 200);

    const adminToCust = await api('/customer-only', { token: adminToken }, rbacBaseUrl);
    assert.equal(adminToCust.status, 403);
  });

  it('POST /api/auth/logout clears the user cart and cascaded cart_items in MySQL', async () => {
    const [pubInsert] = await pool.execute(
      `INSERT INTO publishers (name, publisher_address, phone)
       VALUES (?, '1 Publisher Way', '035555555')`,
      [testPublisherName]
    );
    createdPublisherId = pubInsert.insertId;

    await pool.execute(
      `INSERT INTO books (isbn, title, category, publication_year, publisher_id, price, stock_qty, threshold)
       VALUES (?, 'Logout Test Book', 'Science', 2025, ?, 25.00, 10, 3)`,
      [testIsbn, createdPublisherId]
    );

    const [cartInsert] = await pool.execute(
      'INSERT INTO carts (user_id) VALUES (?)',
      [customerId]
    );
    const cartId = cartInsert.insertId;

    await pool.execute(
      'INSERT INTO cart_items (cart_id, isbn, quantity) VALUES (?, ?, 2)',
      [cartId, testIsbn]
    );

    const logoutRes = await api('/api/auth/logout', {
      method: 'POST',
      token: customerToken,
    });
    assert.equal(logoutRes.status, 200);

    const [cartsLeft] = await pool.execute(
      'SELECT COUNT(*) AS count FROM carts WHERE user_id = ?',
      [customerId]
    );
    const [itemsLeft] = await pool.execute(
      'SELECT COUNT(*) AS count FROM cart_items WHERE cart_id = ?',
      [cartId]
    );
    assert.equal(cartsLeft[0].count, 0);
    assert.equal(itemsLeft[0].count, 0);
  });
});
