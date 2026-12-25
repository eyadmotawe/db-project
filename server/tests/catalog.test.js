import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import { hashPassword } from '../src/utils/auth.js';

const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
const adminEmail = `cat_admin_${suffix}@example.com`;
const adminUsername = `cat_admin_${suffix}`;
const testPublisherName = `Catalog Test Publisher ${suffix}`;
const testAuthorName = `Catalog Test Author ${suffix}`;
const testIsbn = `978-9${String(Date.now()).slice(-9)}`;

let server;
let baseUrl;
let adminToken;
let createdUserId = null;
let createdPublisherId = null;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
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

  const adminHash = await hashPassword('adminpass123');
  const [userInsert] = await pool.execute(
    `INSERT INTO users
       (email, username, password_hash, role, first_name, last_name, shipping_address, phone)
     VALUES (?, ?, ?, 'admin', 'Catalog', 'Admin', 'HQ', '01000000002')`,
    [adminEmail, adminUsername, adminHash]
  );
  createdUserId = userInsert.insertId;

  const loginRes = await api('/api/auth/login', {
    method: 'POST',
    body: { username: adminUsername, password: 'adminpass123' },
  });
  assert.equal(loginRes.status, 200);
  adminToken = loginRes.data.token;

  const [pubInsert] = await pool.execute(
    `INSERT INTO publishers (name, publisher_address, phone)
     VALUES (?, '42 Catalog Ave', '+20 100 111 2222')`,
    [testPublisherName]
  );
  createdPublisherId = pubInsert.insertId;
});

after(async () => {
  try {
    await pool.execute('DELETE FROM book_authors WHERE isbn = ?', [testIsbn]);
    await pool.execute('DELETE FROM books WHERE isbn = ?', [testIsbn]);
    await pool.execute('DELETE FROM authors WHERE name = ?', [testAuthorName]);
    if (createdPublisherId !== null) {
      await pool.execute('DELETE FROM publishers WHERE publisher_id = ?', [
        createdPublisherId,
      ]);
    }
    if (createdUserId !== null) {
      await pool.execute('DELETE FROM users WHERE user_id = ?', [createdUserId]);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
});

describe('Catalog API — Book Cover Image Support', () => {
  const initialCover = 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false';
  const updatedCover = 'https://covers.openlibrary.org/b/isbn/9780345539434-L.jpg?default=false';

  it('POST /api/books rejects invalid cover_image_url schemes', async () => {
    const res = await api('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        isbn: testIsbn,
        title: 'Bad Cover Book',
        category: 'Science',
        publication_year: 2025,
        publisher_id: createdPublisherId,
        price: 19.99,
        stock_qty: 5,
        threshold: 2,
        authors: [testAuthorName],
        cover_image_url: 'javascript:alert(1)',
      },
    });

    assert.equal(res.status, 400);
    assert.ok(res.data.fields?.cover_image_url);
  });

  it('POST /api/books stores cover_image_url and GET endpoints return it', async () => {
    const createRes = await api('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        isbn: testIsbn,
        title: 'Cover Enabled Book',
        category: 'Science',
        publication_year: 2025,
        publisher_id: createdPublisherId,
        price: 29.5,
        stock_qty: 10,
        threshold: 3,
        authors: [testAuthorName],
        cover_image_url: initialCover,
      },
    });
    assert.equal(createRes.status, 201);

    const getRes = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      token: adminToken,
    });
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.cover_image_url, initialCover);

    const listRes = await api(`/api/books?isbn=${encodeURIComponent(testIsbn)}`, {
      token: adminToken,
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.data.length, 1);
    assert.equal(listRes.data[0].cover_image_url, initialCover);
  });

  it('PUT /api/books/:isbn updates, preserves when omitted, and clears cover_image_url', async () => {
    const preserveRes = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        title: 'Cover Enabled Book v2',
        category: 'Science',
        publication_year: 2025,
        publisher_id: createdPublisherId,
        price: 31.0,
        threshold: 3,
        authors: [testAuthorName],
      },
    });
    assert.equal(preserveRes.status, 200);

    const afterPreserve = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      token: adminToken,
    });
    assert.equal(afterPreserve.data.cover_image_url, initialCover);

    const updateRes = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        title: 'Cover Enabled Book v3',
        category: 'Science',
        publication_year: 2025,
        publisher_id: createdPublisherId,
        price: 31.0,
        threshold: 3,
        authors: [testAuthorName],
        cover_image_url: updatedCover,
      },
    });
    assert.equal(updateRes.status, 200);

    const afterUpdate = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      token: adminToken,
    });
    assert.equal(afterUpdate.data.cover_image_url, updatedCover);

    const clearRes = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        title: 'Cover Enabled Book v4',
        category: 'Science',
        publication_year: 2025,
        publisher_id: createdPublisherId,
        price: 31.0,
        threshold: 3,
        authors: [testAuthorName],
        cover_image_url: null,
      },
    });
    assert.equal(clearRes.status, 200);

    const afterClear = await api(`/api/books/${encodeURIComponent(testIsbn)}`, {
      token: adminToken,
    });
    assert.equal(afterClear.data.cover_image_url, null);
  });
});
