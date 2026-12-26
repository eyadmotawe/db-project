import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { checkout, getCart } from './cartApi.js';
import './CartPage.css';

function validate(number, expiry) {
  if (!/^\d{13,19}$/.test(number)) return 'Enter a card number with 13 to 19 digits.';
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry);
  if (!match) return 'Enter the expiry date as MM/YY.';
  // A card stays valid through the last day of its expiry month.
  if (new Date(2000 + Number(match[2]), Number(match[1]), 1) <= new Date()) return 'This card has expired.';
  return '';
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCart().then(setCart).catch((err) => setError(err.message));
  }, []);

  async function submit(event) {
    event.preventDefault();
    const digits = number.replace(/[\s-]/g, '');
    const problem = validate(digits, expiry.trim());
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await checkout({ card_number: digits, expiry_date: expiry.trim() });
      navigate('/orders', { state: { placed: true } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Checkout</h1>
          <p className="page-subtitle">Enter your card details to complete the order.</p>
        </div>
        <Link className="btn btn--secondary" to="/cart">Back to cart</Link>
      </div>

      {error && <div className="alert alert--error" role="alert">{error}</div>}

      {cart && cart.items.length === 0 && (
        <section className="card">
          <h2 className="card-title">Your cart is empty</h2>
          <Link className="btn btn--primary" to="/books">Browse books</Link>
        </section>
      )}

      {cart && cart.items.length > 0 && (
        <form className="card cart-checkout" onSubmit={submit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="card-number">Card number</label>
            <input id="card-number" className="form-input" inputMode="numeric" autoComplete="cc-number"
              value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="card-expiry">Expiry date</label>
            <input id="card-expiry" className="form-input" placeholder="MM/YY" autoComplete="cc-exp"
              value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          </div>
          <p>Total: <strong>{Number(cart.total).toFixed(2)}</strong></p>
          <button type="submit" className="btn btn--primary btn--full" disabled={busy}>
            {busy ? 'Placing order...' : 'Place order'}
          </button>
        </form>
      )}
    </div>
  );
}
