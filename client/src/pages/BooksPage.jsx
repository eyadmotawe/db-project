import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

import AddToCartButton from '../features/cart/AddToCartButton.jsx';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

export default function BooksPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    isbn: searchParams.get('isbn') || '',
    title: searchParams.get('title') || searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    author: searchParams.get('author') || '',
    publisher: searchParams.get('publisher') || '',
  });
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBooks = useCallback(async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value.trim()) params.set(key, value.trim());
      });
      const data = await apiFetch(`/books${params.size ? `?${params}` : ''}`);
      setBooks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadBooks();
  }, []); // Initial load; searching is explicitly submitted.

  function updateFilter(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSearch(event) {
    event.preventDefault();
    const params = {};
    Object.entries(filters).forEach(([key, value]) => {
      if (value.trim()) params[key] = value.trim();
    });
    setSearchParams(params);
    await loadBooks(filters);
  }

  function clearFilters() {
    const empty = { isbn: '', title: '', category: '', author: '', publisher: '' };
    setFilters(empty);
    setSearchParams({});
    loadBooks(empty);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Discover Books</h1>
          <p className="page-subtitle">Search the catalog by ISBN, title, category, author, or publisher.</p>
        </div>
        {isAdmin && <Link className="btn btn--primary" to="/admin/books/new">Add Book</Link>}
      </div>

      <form className="card" onSubmit={handleSearch}>
        <h2 className="card-title">Search the catalog</h2>
        <div className="form-grid">
          <label className="form-field">
            <span className="form-label">ISBN</span>
            <input className="form-input" name="isbn" value={filters.isbn} onChange={updateFilter} placeholder="Enter ISBN" />
          </label>
          <label className="form-field">
            <span>Title</span>
            <input className="form-input" name="title" value={filters.title} onChange={updateFilter} placeholder="Book title" />
          </label>
          <label className="form-field">
            <span className="form-label">Category</span>
            <select className="form-input" name="category" value={filters.category} onChange={updateFilter}>
              <option value="">All categories</option>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label className="form-field">
            <span>Author</span>
            <input className="form-input" name="author" value={filters.author} onChange={updateFilter} placeholder="Author name" />
          </label>
          <label className="form-field">
            <span className="form-label">Publisher</span>
            <input className="form-input" name="publisher" value={filters.publisher} onChange={updateFilter} placeholder="Publisher name" />
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit">Search</button>
          <button className="btn btn--secondary" type="button" onClick={clearFilters}>Clear</button>
        </div>
      </form>

      {error && <div className="alert alert--error">{error}</div>}
      <section className="card" style={{ marginTop: '1rem' }}>
        <div className="section-heading">
          <h2 className="card-title">Books</h2>
          <span>{books.length} result{books.length === 1 ? '' : 's'}</span>
        </div>
        {loading ? <p>Loading books...</p> : books.length === 0 ? <p>No books found.</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Book</th><th>Authors</th><th>Category</th><th>Publisher</th><th>Price</th><th>Availability</th>{isAdmin && <th>Manage</th>}{!isAdmin && <th>Cart</th>}</tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.isbn}>
                    <td><strong>{book.title}</strong><small>{book.isbn} · {book.publication_year}</small></td>
                    <td>{book.authors.join(', ') || '—'}</td>
                    <td>{book.category}</td>
                    <td>{book.publisher_name}</td>
                    <td>{Number(book.price).toFixed(2)}</td>
                    <td><span className={`status-pill ${book.available ? 'status-pill--success' : 'status-pill--muted'}`}>{book.available ? `In stock (${book.stock_qty})` : 'Out of stock'}</span></td>
                    {isAdmin && <td><Link to={`/admin/books/${encodeURIComponent(book.isbn)}/edit`}>Edit / Stock</Link></td>}
                    {!isAdmin && <td><AddToCartButton isbn={book.isbn} available={book.available} /></td>}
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
