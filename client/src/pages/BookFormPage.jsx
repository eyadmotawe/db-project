import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];
const INITIAL = {
  isbn: '', title: '', category: 'Science', publication_year: '',
  publisher_id: '', price: '', stock_qty: '0', threshold: '0', authorsText: '',
};

export default function BookFormPage({ edit = false }) {
  const { isbn: routeIsbn } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [publishers, setPublishers] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const publisherRows = await apiFetch('/publishers');
        setPublishers(publisherRows);
        if (edit) {
          const book = await apiFetch(`/books/${encodeURIComponent(routeIsbn)}`);
          setForm({
            isbn: book.isbn,
            title: book.title,
            category: book.category,
            publication_year: String(book.publication_year),
            publisher_id: String(book.publisher_id),
            price: String(book.price),
            stock_qty: String(book.stock_qty),
            threshold: String(book.threshold),
            authorsText: book.authors.join(', '),
          });
        }
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [edit, routeIsbn]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      isbn: form.isbn.trim(),
      title: form.title.trim(),
      category: form.category,
      publication_year: Number(form.publication_year),
      publisher_id: Number(form.publisher_id),
      price: Number(form.price),
      stock_qty: Number(form.stock_qty),
      threshold: Number(form.threshold),
      authors: form.authorsText.split(',').map((name) => name.trim()).filter(Boolean),
    };

    try {
      if (edit) {
        await apiFetch(`/books/${encodeURIComponent(routeIsbn)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/books', { method: 'POST', body: JSON.stringify(payload) });
      }
      navigate('/books');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStock() {
    const stock = Number(form.stock_qty);
    if (!Number.isInteger(stock) || stock < 0) {
      setError('Stock must be a non-negative whole number.');
      return;
    }
    setError('');
    try {
      await apiFetch(`/books/${encodeURIComponent(routeIsbn)}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock_qty: stock }),
      });
      setError('Stock updated. If it crossed below the threshold, a replenishment order was created.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{edit ? 'Modify Book' : 'Add New Book'}</h1>
          <p className="page-subtitle">{edit ? 'Update book details, authors, or inventory.' : 'Add a book with at least one author and an inventory threshold.'}</p>
        </div>
        <Link className="btn btn--secondary" to="/books">Back to catalog</Link>
      </div>

      {error && <div className={`alert ${error.startsWith('Stock updated') ? 'alert--success' : 'alert--error'}`}>{error}</div>}

      <form className="card" onSubmit={submit}>
        <div className="form-grid">
          <label className="form-field">
            <span className="form-label">ISBN</span>
            <input className="form-input" name="isbn" value={form.isbn} onChange={change} required disabled={edit} />
          </label>
          <label className="form-field">
            <span className="form-label">Book title</span>
            <input className="form-input" name="title" value={form.title} onChange={change} required />
          </label>
          <label className="form-field">
            <span className="form-label">Category</span>
            <select className="form-input" name="category" value={form.category} onChange={change}>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span className="form-label">Publication year</span>
            <input className="form-input" type="number" min="1" max="32767" name="publication_year" value={form.publication_year} onChange={change} required />
          </label>
          <label className="form-field">
            <span className="form-label">Publisher</span>
            <select className="form-input" name="publisher_id" value={form.publisher_id} onChange={change} required>
              <option value="">Select publisher</option>
              {publishers.map((publisher) => <option key={publisher.publisher_id} value={publisher.publisher_id}>{publisher.name}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span className="form-label">Price</span>
            <input className="form-input" type="number" min="0.01" step="0.01" name="price" value={form.price} onChange={change} required />
          </label>
          <label className="form-field">
            <span className="form-label">Stock quantity</span>
            <input className="form-input" type="number" min="0" step="1" name="stock_qty" value={form.stock_qty} onChange={change} required />
          </label>
          <label className="form-field">
            <span className="form-label">Minimum stock threshold</span>
            <input className="form-input" type="number" min="0" step="1" name="threshold" value={form.threshold} onChange={change} required />
          </label>
          <label className="form-field form-field--full">
            <span className="form-label">Authors (comma-separated; at least one)</span>
            <input className="form-input" name="authorsText" value={form.authorsText} onChange={change} placeholder="Author One, Author Two" required />
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit" disabled={saving}>{saving ? 'Saving...' : edit ? 'Save Changes' : 'Add Book'}</button>
          {edit && <button className="btn btn--secondary" type="button" onClick={updateStock}>Update Stock Only</button>}
        </div>
      </form>
    </div>
  );
}
