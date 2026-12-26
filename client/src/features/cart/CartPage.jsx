import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCart, removeCartItem, setCartQuantity } from './cartApi.js';
import './CartPage.css';

/*
 * Expected GET /api/cart response:
 * { items: [{ isbn, title, quantity, unit_price, subtotal, stock_qty }], total }
 */
const money = (value) => Number(value).toFixed(2);

export default function CartPage() {
  const [cart, setCart] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCart(await getCart());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Run a change, then re-read the cart so prices and totals come from the server.
  async function change(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    await load();
    setBusy(false);
  }

  const items = cart?.items ?? [];
  const copies = items.reduce((sum, item) => sum + item.quantity, 0);
  const overStock = items.some((item) => item.quantity > item.stock_qty);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shopping Cart</h1>
          <p className="page-subtitle">Review your books and totals before checkout.</p>
        </div>
        <Link className="btn btn--secondary" to="/books">Continue shopping</Link>
      </div>

      {error && <div className="alert alert--error" role="alert">{error}</div>}

      {!cart ? (
        !error && <p>Loading your cart...</p>
      ) : items.length === 0 ? (
        <section className="card">
          <h2 className="card-title">Your cart is empty</h2>
          <p>Books you add from the catalog appear here.</p>
          <Link className="btn btn--primary" to="/books">Browse books</Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="card cart-items">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Book</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.isbn}>
                      <td>
                        <strong className="cart-title">{item.title}</strong>
                        <small className="cart-isbn">{item.isbn}</small>
                        {item.quantity > item.stock_qty && (
                          <small className="cart-warning">Only {item.stock_qty} in stock</small>
                        )}
                      </td>
                      <td>{money(item.unit_price)}</td>
                      <td>
                        <div className="cart-stepper">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.title}`}
                            disabled={busy || item.quantity <= 1}
                            onClick={() => change(() => setCartQuantity(item.isbn, item.quantity - 1))}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.title}`}
                            disabled={busy || item.quantity >= item.stock_qty}
                            onClick={() => change(() => setCartQuantity(item.isbn, item.quantity + 1))}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td><strong>{money(item.subtotal)}</strong></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          disabled={busy}
                          onClick={() => change(() => removeCartItem(item.isbn))}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <aside className="card">
            <h2 className="card-title">Order summary</h2>
            <dl className="cart-summary">
              <dt>Books</dt><dd>{copies}</dd>
              <dt className="cart-total">Total</dt><dd className="cart-total">{money(cart.total)}</dd>
            </dl>
            {overStock ? (
              <p className="cart-warning">Lower the quantities that exceed stock to check out.</p>
            ) : (
              <Link className="btn btn--primary btn--full" to="/checkout">Go to checkout</Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}