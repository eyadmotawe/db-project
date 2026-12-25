import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import BookCover from '../components/books/BookCover.jsx';
import { getOpenLibraryCoverUrl } from '../utils/bookCover.js';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];
const INITIAL = {
  isbn: '',
  title: '',
  category: 'Science',
  publication_year: '',
  publisher_id: '',
  price: '',
  stock_qty: '0',
  threshold: '0',
  authorsText: '',
  cover_image_url: '',
};

export default function BookFormPage({ edit = false }) {
  const { isbn: routeIsbn } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL);
  const [fieldErrors, setFieldErrors] = useState({});
  const [publishers, setPublishers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const [currentStock, setCurrentStock] = useState(0);
  const [stockInput, setStockInput] = useState('0');
  const [stockFieldError, setStockFieldError] = useState('');
  const [stockError, setStockError] = useState('');
  const [stockSuccess, setStockSuccess] = useState('');
  const [updatingStock, setUpdatingStock] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setSuccess('');
    setFieldErrors({});
    setStockError('');
    setStockSuccess('');
    setStockFieldError('');

    async function load() {
      try {
        const publisherRows = await apiFetch('/publishers');
        if (!active) return;
        setPublishers(publisherRows);

        if (edit) {
          const book = await apiFetch(`/books/${encodeURIComponent(routeIsbn)}`);
          if (!active) return;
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
            cover_image_url: book.cover_image_url || '',
          });
          setCurrentStock(Number(book.stock_qty));
          setStockInput(String(book.stock_qty));
        } else {
          setForm(INITIAL);
          setCurrentStock(0);
          setStockInput('0');
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [edit, routeIsbn]);

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (error) setError('');
    if (success) setSuccess('');
  }

  async function submitDetails(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    setFieldErrors({});

    const payload = {
      isbn: form.isbn.trim(),
      title: form.title.trim(),
      category: form.category,
      publication_year: form.publication_year.trim(),
      publisher_id: form.publisher_id,
      price: form.price.trim(),
      threshold: form.threshold.trim(),
      authors: form.authorsText
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
      cover_image_url: form.cover_image_url.trim() || null,
    };

    if (!edit) {
      payload.stock_qty = form.stock_qty.trim();
    }

    try {
      if (edit) {
        await apiFetch(`/books/${encodeURIComponent(routeIsbn)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('Book details updated successfully.');
      } else {
        await apiFetch('/books', { method: 'POST', body: JSON.stringify(payload) });
        navigate('/books');
      }
    } catch (err) {
      if (err.fields) setFieldErrors(err.fields);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function stepStock(delta) {
    const parsed = stockInput.trim() === '' ? currentStock : Number(stockInput);
    const base = Number.isInteger(parsed) ? parsed : currentStock;
    const next = Math.max(0, base + delta);
    setStockInput(String(next));
    setStockFieldError('');
    setStockError('');
    setStockSuccess('');
  }

  async function submitStock(event) {
    event.preventDefault();
    setStockError('');
    setStockSuccess('');
    setStockFieldError('');

    const raw = stockInput.trim();
    const parsed = raw === '' ? Number.NaN : Number(raw);
    if (!Number.isInteger(parsed) || parsed < 0) {
      setStockFieldError('Enter zero or a positive whole number.');
      setStockError('Stock quantity must be a non-negative whole number.');
      return;
    }

    setUpdatingStock(true);
    try {
      const data = await apiFetch(`/books/${encodeURIComponent(routeIsbn)}/stock`, {
        method: 'PATCH',
        body: JSON.stringify({ stock_qty: parsed }),
      });
      setCurrentStock(data.stock_qty);
      setStockInput(String(data.stock_qty));
      setStockSuccess(data.message || 'Stock updated successfully.');
    } catch (err) {
      if (err.fields?.stock_qty) setStockFieldError(err.fields.stock_qty);
      setStockError(err.message);
    } finally {
      setUpdatingStock(false);
    }
  }

  const parsedAuthors = form.authorsText
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);
  const openLibrarySuggestion = getOpenLibraryCoverUrl(form.isbn);
  const previewBook = {
    isbn: form.isbn,
    title: form.title || 'Book Title Preview',
    category: form.category,
    authors: parsedAuthors,
    cover_image_url: form.cover_image_url,
  };

  function applyCoverUrl(nextUrl) {
    setForm((current) => ({ ...current, cover_image_url: nextUrl }));
    if (fieldErrors.cover_image_url) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.cover_image_url;
        return next;
      });
    }
    if (error) setError('');
    if (success) setSuccess('');
  }

  const parsedThreshold = Number(form.threshold);
  const stockStatusClass =
    currentStock === 0
      ? 'status-pill--muted'
      : Number.isFinite(parsedThreshold) && currentStock < parsedThreshold
        ? 'status-pill--warning'
        : 'status-pill--success';
  const stockStatusLabel =
    currentStock === 0
      ? 'Out of stock'
      : Number.isFinite(parsedThreshold) && currentStock < parsedThreshold
        ? `Below threshold (${currentStock} / min ${parsedThreshold})`
        : `In stock (${currentStock})`;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{edit ? 'Modify Book' : 'Add New Book'}</h1>
          <p className="page-subtitle">
            {edit
              ? 'Update book metadata and authors, or adjust inventory stock separately.'
              : 'Add a book with at least one author and an inventory threshold.'}
          </p>
        </div>
        <Link className="btn btn--secondary" to="/books">
          Back to catalog
        </Link>
      </div>

      {loading ? (
        <section className="card">
          <p className="empty-state">Loading book details...</p>
        </section>
      ) : (
        <div className="stack">
          {edit && (
            <section className="card">
              <div className="section-heading">
                <div>
                  <h2 className="card-title">Inventory &amp; Stock</h2>
                  <p className="card-subtitle" style={{ marginBottom: 0 }}>
                    Updating stock below the minimum threshold ({form.threshold || 0}) automatically creates a publisher replenishment order (+50 copies).
                  </p>
                </div>
                <span className={`status-pill ${stockStatusClass}`}>
                  {stockStatusLabel}
                </span>
              </div>

              {stockError && (
                <div className="alert alert--error" role="alert">
                  {stockError}
                </div>
              )}
              {stockSuccess && (
                <div className="alert alert--success" role="status">
                  {stockSuccess}
                </div>
              )}

              <form onSubmit={submitStock} noValidate>
                <div className="stock-control-row">
                  <div className="form-field stock-control-input">
                    <label className="form-label" htmlFor="book-stock-qty">
                      New stock quantity
                    </label>
                    <input
                      id="book-stock-qty"
                      className={`form-input ${stockFieldError ? 'form-input--error' : ''}`}
                      type="number"
                      min="0"
                      step="1"
                      value={stockInput}
                      onChange={(e) => {
                        setStockInput(e.target.value);
                        if (stockFieldError) setStockFieldError('');
                        if (stockError) setStockError('');
                        if (stockSuccess) setStockSuccess('');
                      }}
                    />
                    {stockFieldError && (
                      <span className="field-error">{stockFieldError}</span>
                    )}
                  </div>

                  <div className="stock-step-group" aria-label="Quick stock adjustments">
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => stepStock(-1)}
                      disabled={updatingStock}
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => stepStock(1)}
                      disabled={updatingStock}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={() => stepStock(10)}
                      disabled={updatingStock}
                    >
                      +10
                    </button>
                  </div>

                  <button
                    className="btn btn--primary"
                    type="submit"
                    disabled={updatingStock}
                  >
                    {updatingStock ? 'Updating...' : 'Update Stock'}
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="card">
            {edit && (
              <>
                <h2 className="card-title">Book Details</h2>
                <p className="card-subtitle">
                  Edit catalog metadata, price, threshold, and authors.
                </p>
              </>
            )}

            {error && (
              <div className="alert alert--error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="alert alert--success" role="status">
                {success}
              </div>
            )}

            <form onSubmit={submitDetails} noValidate>
              <div className="form-grid">
                <label className="form-field">
                  <span className="form-label">ISBN</span>
                  <input
                    className={`form-input ${fieldErrors.isbn ? 'form-input--error' : ''}`}
                    name="isbn"
                    value={form.isbn}
                    onChange={change}
                    required
                    disabled={edit}
                  />
                  {fieldErrors.isbn && (
                    <span className="field-error">{fieldErrors.isbn}</span>
                  )}
                </label>

                <label className="form-field">
                  <span className="form-label">Book title</span>
                  <input
                    className={`form-input ${fieldErrors.title ? 'form-input--error' : ''}`}
                    name="title"
                    value={form.title}
                    onChange={change}
                    required
                  />
                  {fieldErrors.title && (
                    <span className="field-error">{fieldErrors.title}</span>
                  )}
                </label>

                <label className="form-field">
                  <span className="form-label">Category</span>
                  <select
                    className={`form-input ${fieldErrors.category ? 'form-input--error' : ''}`}
                    name="category"
                    value={form.category}
                    onChange={change}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <span className="field-error">{fieldErrors.category}</span>
                  )}
                </label>

                <label className="form-field">
                  <span className="form-label">Publication year</span>
                  <input
                    className={`form-input ${fieldErrors.publication_year ? 'form-input--error' : ''}`}
                    type="number"
                    min="1"
                    max="32767"
                    name="publication_year"
                    value={form.publication_year}
                    onChange={change}
                    required
                  />
                  {fieldErrors.publication_year && (
                    <span className="field-error">{fieldErrors.publication_year}</span>
                  )}
                </label>

                <label className="form-field">
                  <span className="form-label">Publisher</span>
                  <select
                    className={`form-input ${fieldErrors.publisher_id ? 'form-input--error' : ''}`}
                    name="publisher_id"
                    value={form.publisher_id}
                    onChange={change}
                    required
                  >
                    <option value="">Select publisher</option>
                    {publishers.map((publisher) => (
                      <option key={publisher.publisher_id} value={publisher.publisher_id}>
                        {publisher.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.publisher_id && (
                    <span className="field-error">{fieldErrors.publisher_id}</span>
                  )}
                </label>

                <label className="form-field">
                  <span className="form-label">Price</span>
                  <input
                    className={`form-input ${fieldErrors.price ? 'form-input--error' : ''}`}
                    type="number"
                    min="0.01"
                    step="0.01"
                    name="price"
                    value={form.price}
                    onChange={change}
                    required
                  />
                  {fieldErrors.price && (
                    <span className="field-error">{fieldErrors.price}</span>
                  )}
                </label>

                {!edit && (
                  <label className="form-field">
                    <span className="form-label">Initial stock quantity</span>
                    <input
                      className={`form-input ${fieldErrors.stock_qty ? 'form-input--error' : ''}`}
                      type="number"
                      min="0"
                      step="1"
                      name="stock_qty"
                      value={form.stock_qty}
                      onChange={change}
                      required
                    />
                    {fieldErrors.stock_qty && (
                      <span className="field-error">{fieldErrors.stock_qty}</span>
                    )}
                  </label>
                )}

                <label className="form-field">
                  <span className="form-label">Minimum stock threshold</span>
                  <input
                    className={`form-input ${fieldErrors.threshold ? 'form-input--error' : ''}`}
                    type="number"
                    min="0"
                    step="1"
                    name="threshold"
                    value={form.threshold}
                    onChange={change}
                    required
                  />
                  {fieldErrors.threshold && (
                    <span className="field-error">{fieldErrors.threshold}</span>
                  )}
                </label>

                <label className="form-field form-field--full">
                  <span className="form-label">
                    Authors (comma-separated; at least one)
                  </span>
                  <input
                    className={`form-input ${fieldErrors.authors ? 'form-input--error' : ''}`}
                    name="authorsText"
                    value={form.authorsText}
                    onChange={change}
                    placeholder="Author One, Author Two"
                    required
                  />
                  {fieldErrors.authors && (
                    <span className="field-error">{fieldErrors.authors}</span>
                  )}
                </label>

                <div className="form-field form-field--full cover-editor">
                  <div className="cover-editor-preview">
                    <BookCover book={previewBook} size="preview" />
                  </div>

                  <div className="cover-editor-controls">
                    <label className="form-label" htmlFor="book-cover-url">
                      Cover image URL (optional)
                    </label>
                    <input
                      id="book-cover-url"
                      className={`form-input ${
                        fieldErrors.cover_image_url ? 'form-input--error' : ''
                      }`}
                      type="url"
                      name="cover_image_url"
                      value={form.cover_image_url}
                      onChange={change}
                      placeholder="https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg?default=false"
                    />
                    {fieldErrors.cover_image_url ? (
                      <span className="field-error">{fieldErrors.cover_image_url}</span>
                    ) : (
                      <span className="field-hint">
                        Leave blank to automatically try an Open Library cover by ISBN, or fall back to a styled book cover.
                      </span>
                    )}

                    <div className="cover-editor-actions">
                      {openLibrarySuggestion &&
                        form.cover_image_url.trim() !== openLibrarySuggestion && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => applyCoverUrl(openLibrarySuggestion)}
                          >
                            Use Open Library ISBN cover
                          </button>
                        )}
                      {form.cover_image_url && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => applyCoverUrl('')}
                        >
                          Clear URL
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button
                  className="btn btn--primary"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : edit ? 'Save Book Details' : 'Add Book'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
