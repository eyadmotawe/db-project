import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import { CloseIcon, SlidersIcon } from '../components/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];
const ADVANCED_KEYS = ['isbn', 'title', 'author', 'publisher'];
const FILTER_LABELS = {
  q: 'Search',
  category: 'Category',
  isbn: 'ISBN',
  title: 'Title',
  author: 'Author',
  publisher: 'Publisher',
};

function readAdvanced(searchParams) {
  return {
    isbn: searchParams.get('isbn') || '',
    title: searchParams.get('title') || '',
    author: searchParams.get('author') || '',
    publisher: searchParams.get('publisher') || '',
  };
}

export default function BooksPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const urlAdvancedKey = ADVANCED_KEYS.map((k) => searchParams.get(k) || '').join('\0');

  const [advanced, setAdvanced] = useState(() => readAdvanced(searchParams));
  const [filtersOpen, setFiltersOpen] = useState(() =>
    ADVANCED_KEYS.some((key) => Boolean(searchParams.get(key)))
  );
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debounceRef = useRef(null);
  const lastWrittenAdvancedRef = useRef(urlAdvancedKey);

  useEffect(() => {
    if (urlAdvancedKey !== lastWrittenAdvancedRef.current) {
      lastWrittenAdvancedRef.current = urlAdvancedKey;
      const next = readAdvanced(searchParams);
      setAdvanced(next);
      if (ADVANCED_KEYS.some((key) => Boolean(next[key]))) {
        setFiltersOpen(true);
      }
    }
  }, [urlAdvancedKey, searchParams]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    for (const key of ['q', 'category', ...ADVANCED_KEYS]) {
      const value = (searchParams.get(key) || '').trim();
      if (value) params.set(key, value);
    }
    return params.toString();
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    apiFetch(`/books${queryString ? `?${queryString}` : ''}`)
      .then((data) => {
        if (active) setBooks(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryString]);

  const activeAdvancedCount = ADVANCED_KEYS.filter((key) =>
    Boolean((searchParams.get(key) || '').trim())
  ).length;

  const activeChips = useMemo(() => {
    const chips = [];
    for (const key of ['q', 'category', ...ADVANCED_KEYS]) {
      const value = (searchParams.get(key) || '').trim();
      if (value) {
        chips.push({ key, label: FILTER_LABELS[key], value });
      }
    }
    return chips;
  }, [searchParams]);

  function commitAdvanced(nextAdvanced) {
    lastWrittenAdvancedRef.current = ADVANCED_KEYS.map((k) => nextAdvanced[k].trim()).join('\0');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of ADVANCED_KEYS) {
          const trimmed = nextAdvanced[key].trim();
          if (trimmed) {
            next.set(key, trimmed);
          } else {
            next.delete(key);
          }
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleAdvancedChange(event) {
    const { name, value } = event.target;
    const next = { ...advanced, [name]: value };
    setAdvanced(next);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      commitAdvanced(next);
    }, 250);
  }

  function handleAdvancedSubmit(event) {
    event.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    commitAdvanced(advanced);
  }

  function selectCategory(nextCategory) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextCategory && nextCategory !== category) {
          next.set('category', nextCategory);
        } else {
          next.delete('category');
        }
        return next;
      },
      { replace: true }
    );
  }

  function removeFilter(key) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (ADVANCED_KEYS.includes(key)) {
      const next = { ...advanced, [key]: '' };
      setAdvanced(next);
      lastWrittenAdvancedRef.current = ADVANCED_KEYS.map((k) => next[k].trim()).join('\0');
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete(key);
        return next;
      },
      { replace: true }
    );
  }

  function clearAllFilters() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const empty = { isbn: '', title: '', author: '', publisher: '' };
    setAdvanced(empty);
    lastWrittenAdvancedRef.current = ADVANCED_KEYS.map(() => '').join('\0');
    setSearchParams({}, { replace: true });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Discover Books</h1>
          <p className="page-subtitle">
            Use the search bar above or filter by category, ISBN, author, and publisher.
          </p>
        </div>
        {isAdmin && (
          <Link className="btn btn--primary" to="/admin/books/new">
            Add Book
          </Link>
        )}
      </div>

      <div className="catalog-toolbar">
        <div className="pill-row" role="tablist" aria-label="Book categories">
          <button
            type="button"
            className={`pill ${!category ? 'pill--active' : ''}`}
            onClick={() => selectCategory('')}
          >
            All
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${category === cat ? 'pill--active' : ''}`}
              onClick={() => selectCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`filter-toggle ${filtersOpen || activeAdvancedCount > 0 ? 'filter-toggle--active' : ''}`}
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <SlidersIcon />
          <span>Filters</span>
          {activeAdvancedCount > 0 && (
            <span className="filter-badge">{activeAdvancedCount}</span>
          )}
        </button>
      </div>

      {filtersOpen && (
        <form className="card filter-drawer" onSubmit={handleAdvancedSubmit}>
          <div className="filter-grid">
            <label className="form-field">
              <span className="form-label">ISBN</span>
              <input
                className="form-input form-input--compact"
                name="isbn"
                value={advanced.isbn}
                onChange={handleAdvancedChange}
                placeholder="e.g. 978-013..."
              />
            </label>
            <label className="form-field">
              <span className="form-label">Title</span>
              <input
                className="form-input form-input--compact"
                name="title"
                value={advanced.title}
                onChange={handleAdvancedChange}
                placeholder="Exact or partial title"
              />
            </label>
            <label className="form-field">
              <span className="form-label">Author</span>
              <input
                className="form-input form-input--compact"
                name="author"
                value={advanced.author}
                onChange={handleAdvancedChange}
                placeholder="Author name"
              />
            </label>
            <label className="form-field">
              <span className="form-label">Publisher</span>
              <input
                className="form-input form-input--compact"
                name="publisher"
                value={advanced.publisher}
                onChange={handleAdvancedChange}
                placeholder="Publisher name"
              />
            </label>
          </div>
        </form>
      )}

      {activeChips.length > 0 && (
        <div className="active-filters">
          {activeChips.map((chip) => (
            <span key={chip.key} className="filter-chip">
              <span className="filter-chip-label">{chip.label}:</span> {chip.value}
              <button
                type="button"
                className="filter-chip-remove"
                aria-label={`Remove ${chip.label} filter`}
                onClick={() => removeFilter(chip.key)}
              >
                <CloseIcon size={13} />
              </button>
            </span>
          ))}
          <button
            type="button"
            className="filter-clear-link"
            onClick={clearAllFilters}
          >
            Clear all
          </button>
        </div>
      )}

      {error && <div className="alert alert--error">{error}</div>}

      <section className="card">
        <div className="section-heading">
          <h2 className="card-title">
            {category ? `${category} Books` : 'Catalog'}
          </h2>
          <span className="result-count">
            {loading
              ? 'Searching...'
              : `${books.length} result${books.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {loading ? (
          <p className="empty-state">Loading books...</p>
        ) : books.length === 0 ? (
          <div className="empty-state">
            <p>
              {activeChips.length > 0 || q
                ? 'No books match your current search or filters.'
                : 'No books are in the catalog yet.'}
            </p>
            {activeChips.length > 0 && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={clearAllFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Authors</th>
                  <th>Category</th>
                  <th>Publisher</th>
                  <th>Price</th>
                  <th>Availability</th>
                  {isAdmin && <th>Manage</th>}
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.isbn}>
                    <td>
                      <div className="book-cell-title">{book.title}</div>
                      <div className="book-cell-meta">
                        {book.isbn} · {book.publication_year}
                      </div>
                    </td>
                    <td>{book.authors.join(', ') || '—'}</td>
                    <td>
                      <span className="category-tag">{book.category}</span>
                    </td>
                    <td>{book.publisher_name}</td>
                    <td className="price-cell">${Number(book.price).toFixed(2)}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          book.available
                            ? 'status-pill--success'
                            : 'status-pill--muted'
                        }`}
                      >
                        {book.available
                          ? `In stock (${book.stock_qty})`
                          : 'Out of stock'}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <Link
                          className="table-action-link"
                          to={`/admin/books/${encodeURIComponent(book.isbn)}/edit`}
                        >
                          Edit / Stock
                        </Link>
                      </td>
                    )}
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
