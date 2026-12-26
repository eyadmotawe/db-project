import { useState } from 'react';
import { addToCart } from './cartApi.js';
import './CartPage.css';

export default function AddToCartButton({ isbn, available }) {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function add() {
    setStatus('adding');
    setError('');
    try {
      await addToCart(isbn);
      setStatus('added');
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  return (
    <>
      <button type="button" className="btn btn--primary btn--sm" disabled={!available || status === 'adding'} onClick={add}>
        {status === 'adding' ? 'Adding...' : status === 'added' ? 'Added. Add another' : 'Add to Cart'}
      </button>
      {error && <small className="cart-warning" role="alert">{error}</small>}
    </>
  );
}
