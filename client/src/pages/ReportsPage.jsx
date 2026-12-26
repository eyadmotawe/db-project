import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client.js';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDefaultDateRange() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState(getDefaultDateRange);
  const [salesReport, setSalesReport] = useState(null);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState('');

  const [topCustomers, setTopCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState('');

  const [selectedCategory, setSelectedCategory] = useState('Science');
  const [topBooks, setTopBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const [booksError, setBooksError] = useState('');

  const [lookupIsbn, setLookupIsbn] = useState('');
  const [bookOrderStats, setBookOrderStats] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const [pendingOrders, setPendingOrders] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingError, setPendingError] = useState('');

  useEffect(() => {
    async function loadInitial() {
      setCustomersLoading(true);
      setPendingLoading(true);

      const [customersResult, pendingResult] = await Promise.allSettled([
        apiFetch('/reports/top-customers'),
        apiFetch('/reports/pending-orders'),
      ]);

      if (customersResult.status === 'fulfilled') {
        setTopCustomers(customersResult.value);
      } else {
        setCustomersError(customersResult.reason?.message || 'Could not load top customers.');
      }
      setCustomersLoading(false);

      if (pendingResult.status === 'fulfilled') {
        setPendingOrders(pendingResult.value);
      } else {
        setPendingError(pendingResult.reason?.message || 'Could not load pending orders.');
      }
      setPendingLoading(false);
    }

    loadInitial();
  }, []);

  useEffect(() => {
    async function loadTopBooks() {
      setBooksLoading(true);
      setBooksError('');
      try {
        const data = await apiFetch(
          `/reports/top-books?category=${encodeURIComponent(selectedCategory)}`
        );
        setTopBooks(data.books || []);
      } catch (err) {
        setTopBooks([]);
        setBooksError(err.message || 'Could not load top books.');
      } finally {
        setBooksLoading(false);
      }
    }

    loadTopBooks();
  }, [selectedCategory]);

  async function handleSalesSubmit(event) {
    event.preventDefault();
    setSalesLoading(true);
    setSalesError('');
    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });
      const data = await apiFetch(`/reports/sales?${params}`);
      setSalesReport(data);
    } catch (err) {
      setSalesReport(null);
      setSalesError(err.message || 'Could not generate sales report.');
    } finally {
      setSalesLoading(false);
    }
  }

  async function handleIsbnLookup(event) {
    event.preventDefault();
    const trimmed = lookupIsbn.trim();
    if (!trimmed) {
      setLookupError('Enter an ISBN to look up replenishment orders.');
      setBookOrderStats(null);
      return;
    }

    setLookupLoading(true);
    setLookupError('');
    try {
      const data = await apiFetch(
        `/reports/book-orders/${encodeURIComponent(trimmed)}`
      );
      setBookOrderStats(data);
    } catch (err) {
      setBookOrderStats(null);
      setLookupError(err.message || 'Could not load book order count.');
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">System Reports</h1>
          <p className="page-subtitle">
            Sales analytics, top customers, best-selling titles, and replenishment tracking.
          </p>
        </div>
        <Link className="btn btn--secondary" to="/admin/publisher-orders">
          Manage Publisher Orders
        </Link>
      </div>

      {/* 1. Sales by Date Range */}
      <section className="card">
        <h2 className="card-title">Total Sales by Time Period</h2>
        <p className="card-subtitle">
          Calculate total orders, copies sold, and revenue between two dates (inclusive).
        </p>

        {salesError && (
          <div className="alert alert--error" role="alert">
            {salesError}
          </div>
        )}

        <form className="report-toolbar" onSubmit={handleSalesSubmit}>
          <label className="form-field">
            <span className="form-label">Start Date</span>
            <input
              type="date"
              className="form-input"
              value={dateRange.startDate}
              onChange={(e) =>
                setDateRange((prev) => ({ ...prev, startDate: e.target.value }))
              }
              required
            />
          </label>
          <label className="form-field">
            <span className="form-label">End Date</span>
            <input
              type="date"
              className="form-input"
              value={dateRange.endDate}
              onChange={(e) =>
                setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
              }
              required
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={salesLoading}>
            {salesLoading ? 'Generating...' : 'Run Sales Report'}
          </button>
        </form>

        {salesReport && (
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">Total Orders</span>
              <strong className="stat-value">{salesReport.total_orders}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Books Sold</span>
              <strong className="stat-value">{salesReport.total_books_sold}</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Revenue</span>
              <strong className="stat-value">{formatMoney(salesReport.total_revenue)}</strong>
            </div>
          </div>
        )}
      </section>

      {/* 2. Top 5 Customers (Last 3 Months) */}
      <section className="card">
        <div className="section-heading">
          <h2 className="card-title">Top 5 Customers (Last 3 Months)</h2>
          <span>Ranked by total purchase amount</span>
        </div>

        {customersError && (
          <div className="alert alert--error" role="alert">
            {customersError}
          </div>
        )}

        {customersLoading ? (
          <p>Loading top customers...</p>
        ) : topCustomers.length === 0 ? (
          <p>No customer purchases recorded in the last 3 months.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {topCustomers.map((customer, index) => (
                  <tr key={customer.user_id}>
                    <td>#{index + 1}</td>
                    <td>
                      <strong>
                        {customer.first_name} {customer.last_name}
                      </strong>
                      <small>@{customer.username}</small>
                    </td>
                    <td>{customer.email}</td>
                    <td>{customer.order_count}</td>
                    <td>{formatMoney(customer.total_spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Top 3 Selling Books by Category */}
      <section className="card">
        <div className="section-heading">
          <h2 className="card-title">Top 3 Selling Books by Category</h2>
          <select
            className="form-input"
            style={{ width: 'auto', minWidth: '170px' }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Select book category"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {booksError && (
          <div className="alert alert--error" role="alert">
            {booksError}
          </div>
        )}

        {booksLoading ? (
          <p>Loading top books...</p>
        ) : topBooks.length === 0 ? (
          <p>No sales recorded in {selectedCategory} yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Book</th>
                  <th>Copies Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {topBooks.map((book, index) => (
                  <tr key={book.isbn}>
                    <td>#{index + 1}</td>
                    <td>
                      <strong>{book.title}</strong>
                      <small>{book.isbn}</small>
                    </td>
                    <td>{book.total_copies_sold}</td>
                    <td>{formatMoney(book.total_revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Replenishment Orders Count by ISBN */}
      <section className="card">
        <h2 className="card-title">Replenishment Orders for a Specific Book</h2>
        <p className="card-subtitle">
          Shows how many times a book has been ordered from its publisher.
        </p>

        {lookupError && (
          <div className="alert alert--error" role="alert">
            {lookupError}
          </div>
        )}

        <form className="report-toolbar" onSubmit={handleIsbnLookup}>
          <label className="form-field" style={{ flex: 1 }}>
            <span className="form-label">ISBN</span>
            <input
              type="text"
              className="form-input"
              value={lookupIsbn}
              onChange={(e) => setLookupIsbn(e.target.value)}
              placeholder="e.g. 978-0-26-203384-8"
              required
            />
          </label>
          <button type="submit" className="btn btn--primary" disabled={lookupLoading}>
            {lookupLoading ? 'Checking...' : 'Check Orders'}
          </button>
        </form>

        {bookOrderStats && (
          <div style={{ marginTop: '1rem' }}>
            <p style={{ margin: '0 0 0.75rem', color: 'var(--text-secondary)' }}>
              <strong>{bookOrderStats.title}</strong> ({bookOrderStats.isbn})
            </p>
            <div className="stat-grid">
              <div className="stat-card">
                <span className="stat-label">Times Ordered</span>
                <strong className="stat-value">{bookOrderStats.total_orders}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Pending</span>
                <strong className="stat-value">{bookOrderStats.pending_orders}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Confirmed</span>
                <strong className="stat-value">{bookOrderStats.confirmed_orders}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Total Units Ordered</span>
                <strong className="stat-value">
                  {bookOrderStats.total_quantity_ordered}
                </strong>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 5. Pending Publisher Orders */}
      <section className="card">
        <div className="section-heading">
          <h2 className="card-title">Pending (Unconfirmed) Publisher Orders</h2>
          <span>
            {pendingOrders.length} pending
          </span>
        </div>

        {pendingError && (
          <div className="alert alert--error" role="alert">
            {pendingError}
          </div>
        )}

        {pendingLoading ? (
          <p>Loading pending orders...</p>
        ) : pendingOrders.length === 0 ? (
          <p>No pending publisher orders.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>ISBN</th>
                  <th>Book Title</th>
                  <th>Publisher</th>
                  <th>Ordered Quantity</th>
                  <th>Order Date</th>
                </tr>
              </thead>
              <tbody>
                {pendingOrders.map((order) => (
                  <tr key={order.order_id}>
                    <td>#{order.order_id}</td>
                    <td>{order.isbn}</td>
                    <td>{order.title}</td>
                    <td>{order.publisher_name}</td>
                    <td>{order.quantity}</td>
                    <td>{formatDate(order.order_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}