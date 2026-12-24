import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api/client.js';

const STATUS_FILTERS = ['All', 'Pending', 'Confirmed'];

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
}

export default function PublisherOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('All');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadOrders = useCallback(async (selectedStatus = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const query =
        selectedStatus === 'All'
          ? ''
          : `?status=${encodeURIComponent(selectedStatus)}`;
      const data = await apiFetch(`/publisher-orders${query}`);
      setOrders(data);
    } catch (err) {
      setError(err.message || 'Could not load publisher orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadOrders(statusFilter);
  }, [statusFilter, loadOrders]);

  async function handleConfirm(order) {
    setConfirmingId(order.order_id);
    setError('');
    setMessage('');
    try {
      const result = await apiFetch(`/publisher-orders/${order.order_id}/confirm`, {
        method: 'PATCH',
      });
      const updatedStock = result?.order?.stock_qty;
      setMessage(
        `Order #${order.order_id} confirmed. Added ${order.quantity} cop${
          order.quantity === 1 ? 'y' : 'ies'
        } of "${order.title}"${
          updatedStock !== undefined ? ` (new stock: ${updatedStock}).` : '.'
        }`
      );
      await loadOrders(statusFilter);
    } catch (err) {
      setError(err.message || 'Could not confirm publisher order.');
    } finally {
      setConfirmingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Publisher Orders</h1>
          <p className="page-subtitle">
            Review automatic replenishment orders and confirm deliveries to increment stock.
          </p>
        </div>
        <div className="pill-row" role="group" aria-label="Filter orders by status">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              className={`pill pill--button ${
                statusFilter === status ? 'pill--active' : ''
              }`}
              onClick={() => {
                setMessage('');
                setStatusFilter(status);
              }}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="alert alert--success" role="status">
          {message}
        </div>
      )}

      <section className="card">
        <div className="section-heading">
          <h2 className="card-title">
            {statusFilter === 'All' ? 'All Orders' : `${statusFilter} Orders`}
          </h2>
          <span>
            {orders.length} order{orders.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <p>Loading publisher orders...</p>
        ) : orders.length === 0 ? (
          <p>No publisher orders found for this filter.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Book</th>
                  <th>Publisher</th>
                  <th>Ordered Qty</th>
                  <th>Current Stock</th>
                  <th>Order Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.order_id}>
                    <td>#{order.order_id}</td>
                    <td>
                      <strong>{order.title}</strong>
                      <small>{order.isbn}</small>
                    </td>
                    <td>{order.publisher_name}</td>
                    <td>{order.quantity}</td>
                    <td>{order.stock_qty}</td>
                    <td>{formatDate(order.order_date)}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          order.status === 'Confirmed'
                            ? 'status-pill--success'
                            : 'status-pill--warning'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td>
                      {order.status === 'Pending' ? (
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          disabled={confirmingId === order.order_id}
                          onClick={() => handleConfirm(order)}
                        >
                          {confirmingId === order.order_id
                            ? 'Confirming...'
                            : 'Confirm Order'}
                        </button>
                      ) : (
                        <span className="field-hint">Received</span>
                      )}
                    </td>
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