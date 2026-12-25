# Shared Team Contract (Phase 1)

This document freezes the database conventions, authentication middleware interface, REST API routes, and frontend route structure so Members 1–4 can build in parallel on independent branches and integrate cleanly in Phase 3.

---

## 1. Frozen Database Conventions (`db/schema.sql`)

All 10 tables and 5 query indexes are defined in `db/schema.sql`. Key conventions every member must follow:

- **`users.role`:** Lowercase `'customer'` (default) or `'admin'`. JavaScript role checks must match lowercase (`req.user.role === 'admin'`).
- **`books.category`:** Exact Title Case values: `'Science'`, `'Art'`, `'Religion'`, `'History'`, `'Geography'`.
- **`books.cover_image_url`:** Optional nullable `VARCHAR(500)` URL for book cover imagery (`DEFAULT NULL`, backward-compatible).
- **`publishers`:** Address column is named **`publisher_address`** (not `address`).
- **`authors` & `book_authors`:** Separate normalized `authors(author_id, name UNIQUE)` table linked via `book_authors(isbn, author_id)`.
  - When adding books, upsert author names into `authors` and link in `book_authors` within a single transaction (minimum 1 author).
  - When searching books, group by `books.isbn` (e.g., `GROUP_CONCAT`) so multi-author books never duplicate rows.
- **`carts` & `cart_items`:** One cart per user (`carts.user_id UNIQUE`), items stored in `cart_items(cart_id, isbn, quantity)`.
  - **Logout cart clearing:** `DELETE FROM carts WHERE user_id = ?;` (cascades automatically to `cart_items`).
- **`customer_order_items.unit_price`:** Snapshot `books.price` at checkout time so later price edits never alter historical orders or reports.
- **`publisher_orders.status`:** Exact Title Case values: `'Pending'` (default) or `'Confirmed'`.

### Trigger Ownership (`db/triggers.sql`)
- **Member 2:** `trg_prevent_negative_stock` (`BEFORE UPDATE ON books`), `trg_auto_replenish` (`AFTER UPDATE ON books`).
- **Member 4:** `trg_confirm_publisher_order` (`AFTER UPDATE ON publisher_orders`) + optional `BEFORE UPDATE` guard preventing `'Confirmed' -> 'Pending'`.

---

## 2. Auth & RBAC Middleware Contract (`server/src/middleware/auth.js`)

Owned by **Member 1** and imported by Members 2, 3, and 4:

- **`requireAuth`:** Validates the JWT sent in the `Authorization: Bearer <token>` header and attaches:
  ```js
  req.user = { user_id, username, role }; // role: 'customer' | 'admin'
  ```
  Returns `401 { "error": "Authentication required" }` if missing or `401 { "error": "Invalid or expired token" }` if invalid/expired.
- **`requireAdmin`:** Must run after `requireAuth`. Returns `403 { "error": "Admin access required" }` if `req.user.role !== 'admin'`.
- **`requireCustomer`:** Must run after `requireAuth`. Returns `403 { "error": "Customer access required" }` if `req.user.role !== 'customer'`.

### Safe User Shape (Never Return `password_hash`)
```json
{
  "user_id": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "first_name": "Jane",
  "last_name": "Doe",
  "shipping_address": "123 Main St",
  "phone": "01000000000",
  "role": "customer"
}
```

### Standard Error Response Shape
All error responses return JSON `{ "error": "Clear message" }` (validation errors may also include `"fields": { "<field>": "Reason" }`) with standard HTTP codes:
- `400` Validation error or DB trigger rejection (e.g., negative stock `SQLSTATE '45000'`)
- `401` Unauthenticated / invalid credentials
- `403` Forbidden (wrong role)
- `404` Resource not found
- `409` Duplicate unique key (`ER_DUP_ENTRY` on `username`, `email`, `isbn`, `publishers.name`)
- `500` Unexpected server error

---

## 3. REST API Route Contract (`/api`)

### Member 1 — Auth & User Profile
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Public | Customer-only signup (forces `role = 'customer'`). |
| `POST` | `/api/auth/login` | Public | Admin or Customer login. Returns token + user object. |
| `POST` | `/api/auth/logout` | Auth | Deletes user's `carts` row (cascades `cart_items`). |
| `GET` | `/api/auth/me` | Auth | Returns current authenticated user. |
| `GET` | `/api/profile` | Auth | Returns current user's profile. |
| `PUT` | `/api/profile` | Auth | Updates personal info and/or password (cannot change `role`). |

### Member 2 — Catalog, Inventory & Search
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/publishers` | Auth | Lists publishers (`publisher_id`, `name`, `publisher_address`, `phone`). |
| `POST` | `/api/publishers` | Admin | Creates a publisher. |
| `GET` | `/api/authors` | Auth | Lists authors (`author_id`, `name`). |
| `GET` | `/api/books` | Auth | Search by query params: `isbn`, `title`, `category`, `author`, `publisher`. Deduplicated with authors list, `cover_image_url`, & stock availability. |
| `GET` | `/api/books/:isbn` | Auth | Single book detail with authors & `cover_image_url`. |
| `POST` | `/api/books` | Admin | Transactional add book + `>= 1` authors + `stock_qty` + `threshold` + optional `cover_image_url`. |
| `PUT` | `/api/books/:isbn` | Admin | Transactional update book metadata, optional `cover_image_url`, & authors. |
| `PATCH` | `/api/books/:isbn/stock` | Admin | Updates `stock_qty`; surfaces `trg_prevent_negative_stock` as `400`. |

### Member 3 — Cart, Checkout & Order History
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/cart` | Customer | Returns cart items with unit price, line subtotal, and cart total. |
| `POST` | `/api/cart` | Customer | Body `{ isbn, quantity }`; upserts into `carts` + `cart_items`. |
| `PATCH` | `/api/cart/:isbn` | Customer | Updates item quantity (`quantity > 0`). |
| `DELETE` | `/api/cart/:isbn` | Customer | Removes a book from the user's cart. |
| `POST` | `/api/checkout` | Customer | Validates card number & expiry (never stored), executes ACID transaction (create order + items with `unit_price` snapshot + deduct stock + clear cart). |
| `GET` | `/api/orders` | Customer | Lists current customer's past orders with line items (`order_id`, `order_date`, `total_price`, items with `isbn`, `title`, `quantity`, `unit_price`). |

### Member 4 — Publisher Orders & Reports
| Method | Endpoint | Access | Notes |
|---|---|---|---|
| `GET` | `/api/publisher-orders` | Admin | Lists publisher orders (optional `?status=Pending\|Confirmed`). |
| `PATCH` | `/api/publisher-orders/:id/confirm` | Admin | Updates `status = 'Confirmed'` (triggers stock increment). |
| `GET` | `/api/reports/sales` | Admin | Query `?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` → total books sold & total revenue. |
| `GET` | `/api/reports/top-customers` | Admin | Top 5 customers in last 3 months by total purchase amount (desc). |
| `GET` | `/api/reports/top-books` | Admin | Query `?category=...` → top 3 selling books in category by copies sold (desc). |
| `GET` | `/api/reports/book-orders/:isbn` | Admin | Total replenishment orders placed for `isbn`. |
| `GET` | `/api/reports/pending-orders` | Admin | Unconfirmed publisher orders (`order_id`, `isbn`, `quantity`, `order_date`). |

---

## 4. Frontend Route Map (`client/src/`)

Member 1 provides `AuthContext` (`useAuth()`), `ProtectedRoute`, `Layout`, and `Navbar`:

| Route | Owner | Access |
|---|---|---|
| `/login` | Member 1 | Public |
| `/signup` | Member 1 | Public |
| `/profile` | Member 1 | Auth |
| `/books` | Member 2 | Auth (Customer: Add to Cart, Admin: Edit/Stock) |
| `/admin/books/new` | Member 2 | Admin |
| `/admin/books/:isbn/edit` | Member 2 | Admin |
| `/admin/publishers` | Member 2 | Admin |
| `/cart` | Member 3 | Customer |
| `/checkout` | Member 3 | Customer |
| `/orders` | Member 3 | Customer |
| `/admin/publisher-orders` | Member 4 | Admin |
| `/admin/reports` | Member 4 | Admin |

---

## 5. Seed Password Sync (Member 1 ↔ Member 4)

All user passwords in `db/seed.sql` (including the pre-seeded `'admin'` account) must be valid `bcryptjs` hashes so they work with `POST /api/auth/login`. Member 1 will provide the bcrypt hash helper/values once Step 1 auth is added.
