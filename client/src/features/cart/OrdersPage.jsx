import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getOrders } from './cartApi.js';
import './CartPage.css';

export default function OrdersPage() {
  const { state } = useLocation();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getOrders().then(setOrders).catch((err) => setError(err.message));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Past Orders</h1>
          <p className="page-subtitle">Your completed orders and the books in each.</p>
        </div>
      </div>

      {state?.placed && <p className="cart-success" role="status">Your order was placed.</p>}
      {error && <div className="alert alert--error" role="alert">{error}</div>}
      {!orders && !error && <p>Loading your orders...</p>}
      {orders?.length === 0 && <section className="card">You have no orders yet.</section>}

      {orders?.map((order) => (
        <section className="card cart-order" key={order.order_id}>
          <h2 className="card-title">Order #{order.order_id}</h2>
          <p className="cart-isbn">
            {new Date(order.order_date).toLocaleString()} · Total {Number(order.total_price).toFixed(2)}
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>ISBN</th><th>Book</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th></tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.isbn}>
                    <td>{item.isbn}</td>
                    <td>{item.title}</td>
                    <td>{item.quantity}</td>
                    <td>{Number(item.unit_price).toFixed(2)}</td>
                    <td>{(item.quantity * item.unit_price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
