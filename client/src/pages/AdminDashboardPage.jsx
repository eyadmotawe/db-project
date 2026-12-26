import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api/client.js';

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      setLoading(true);
      setError('');
      try {
        const data = await apiFetch('/reports/dashboard-summary');
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(err.message || 'Could not load admin dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSummary();
    return () => {
      active = false;
    };
  }, []);

  const lowStockBooks = summary?.low_stock_books || [];
  const recentPending = summary?.recent_pending_orders || [];

  return (
    <div className="stack">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Store overview, low-stock alerts, pending publisher orders, and quick links.
          </p>
        </div>
        <div className="quick-actions">
          <Link className="btn btn--secondary" to="/admin/publisher-orders">
            Publisher Orders
          </Link>
          <Link className="btn btn--primary" to="/admin/reports">
            System Reports
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <section className="card">
          <p>Loading dashboard summary...</p>
        </section>
      ) : summary ? (
        <>
          {/* KPI Summary Cards */}
          <section className="card">
            <div className="section-heading">
              <h2 className="card-title">Store Snapshot</h2>
              <span>Live metrics from MySQL</span>
            </div>

            <div className="stat-grid" style={{ marginTop: 0 }}>
              <div className="stat-card">
                <span className="stat-label">Total Books</span>
                <strong className="stat-value">{summary.total_books}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Publishers</span>
                <strong className="stat-value">{summary.total_publishers}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Customers</span>
                <strong className="stat-value">{summary.total_customers}</strong>
              </div>
              <div
                className={`stat-card ${
                  summary.low_stock_count > 0 ? 'stat-card--alert' : ''
                }`}
              >
                <span className="stat-label">Low-Stock Titles</span>
                <strong className="stat-value">{summary.low_stock_count}</strong>
              </div>
              <div
                className={`stat-card ${
                  summary.pending_orders_count > 0 ? 'stat-card--alert' : ''
                }`}
              >
                <span className="stat-label">Pending Publisher Orders</span>
                <strong className="stat-value">{summary.pending_orders_count}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Confirmed Orders</span>
                <strong className="stat-value">{summary.confirmed_orders_count}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Orders (Last 30 Days)</span>
                <strong className="stat-value">{summary.orders_last_30_days}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Books Sold (Last 30 Days)</span>
                <strong className="stat-value">{summary.books_sold_last_30_days}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Revenue (Last 30 Days)</span>
                <strong className="stat-value">
                  {formatMoney(summary.revenue_last_30_days)}
                </strong>
              </div>
            </div>
          </section>

          {/* Quick Navigation */}
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: '0.75rem' }}>
              Quick Management Actions
            </h2>
            <div className="quick-actions">
              <Link className="btn btn--primary" to="/admin/publisher-orders">
                Confirm Publisher Orders
              </Link>
              <Link className="btn btn--secondary" to="/admin/reports">
                Open System Reports
              </Link>
              <Link className="btn btn--secondary" to="/books">
                Browse Catalog &amp; Search
              </Link>
            </div>
          </section>

          {/* Operational Queues */}
          <div className="dashboard-grid">
            <section className="card">
              <div className="section-heading">
                <h2 className="card-title">Books Below Threshold</h2>
                <span>{summary.low_stock_count} alert{summary.low_stock_count === 1 ? '' : 's'}</span>
              </div>

              {lowStockBooks.length === 0 ? (
                <p>All books are currently at or above their minimum threshold.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Book</th>
                        <th>Category</th>
                        <th>Stock / Threshold</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockBooks.map((book) => (
                        <tr key={book.isbn}>
                          <td>
                            <strong>{book.title}</strong>
                            <small>{book.isbn}</small>
                          </td>
                          <td>{book.category}</td>
                          <td>
                            <span className="status-pill status-pill--warning">
                              {book.stock_qty} / {book.threshold}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card">
              <div className="section-heading">
                <h2 className="card-title">Oldest Pending Restocks</h2>
                <Link to="/admin/publisher-orders" className="auth-link">
                  View all
                </Link>
              </div>

              {recentPending.length === 0 ? (
                <p>No pending publisher orders right now.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Book</th>
                        <th>Qty</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPending.map((order) => (
                        <tr key={order.order_id}>
                          <td>#{order.order_id}</td>
                          <td>
                            <strong>{order.title}</strong>
                            <small>{order.publisher_name}</small>
                          </td>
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
        </>
      ) : null}
    </div>
  );
}