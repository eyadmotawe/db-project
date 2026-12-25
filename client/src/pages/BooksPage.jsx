import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../api/client.js';
import BookCard from '../components/books/BookCard.jsx';
import BookShelfRow from '../components/books/BookShelfRow.jsx';
import BookTable from '../components/books/BookTable.jsx';
import {
  CloseIcon,
  GridViewIcon,
  SlidersIcon,
  TableViewIcon,
} from '../components/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];
const ADVANCED_KEYS = ['isbn', 'title', 'author', 'publisher'];
const VIEW_STORAGE_KEY = 'bookbase_admin_catalog_view';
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

function readSavedViewMode() {
  try {
    const stored = localStorage.getItem(VIEW_STORAGE_KEY);
    return stored === 'table' ? 'table' : 'visual';
  } catch {
    return 'visual';
  }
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
  const [viewMode, setViewMode] = useState(() => readSavedViewMode());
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

  const hasActiveFilters = activeChips.length > 0;
  const effectiveViewMode = isAdmin ? viewMode : 'visual';

  const shelves = useMemo(() => {
    const grouped = new Map();
    for (const cat of CATEGORIES) {
      grouped.set(cat, []);
    }
    for (const book of books) {
      if (!grouped.has(book.category)) {
        grouped.set(book.category, []);
      }
      grouped.get(book.category).push(book);
    }
    return [...grouped.entries()]
      .filter(([, list]) => list.length > 0)
      .map(([cat, list]) => ({ category: cat, books: list }));
  }, [books]);

  function changeViewMode(nextMode) {
    setViewMode(nextMode);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  }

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

  function openCategoryFromShelf(targetCategory) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('category', targetCategory);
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

  const inStockCount = useMemo(
    () => books.filter((book) => book.available).length,
    [books]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Discover Books</h1>
          <p className="page-subtitle">
            Browse curated category shelves or filter by ISBN, title, author, and publisher.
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

        <div className="catalog-toolbar-actions">
          {isAdmin && (
            <div className="view-toggle" role="group" aria-label="Catalog view">
              <button
                type="button"
                className={`view-toggle-btn ${
                  effectiveViewMode === 'visual' ? 'view-toggle-btn--active' : ''
                }`}
                aria-pressed={effectiveViewMode === 'visual'}
                onClick={() => changeViewMode('visual')}
              >
                <GridViewIcon size={15} />
                <span>Cards</span>
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${
                  effectiveViewMode === 'table' ? 'view-toggle-btn--active' : ''
                }`}
                aria-pressed={effectiveViewMode === 'table'}
                onClick={() => changeViewMode('table')}
              >
                <TableViewIcon size={15} />
                <span>Table</span>
              </button>
            </div>
          )}

          <button
            type="button"
            className={`filter-toggle ${
              filtersOpen || activeAdvancedCount > 0 ? 'filter-toggle--active' : ''
            }`}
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

      {loading ? (
        effectiveViewMode === 'table' ? (
          <section className="card">
            <p className="empty-state">Loading books...</p>
          </section>
        ) : (
          <section className="card">
            <div className="book-grid" aria-busy="true" aria-label="Loading books">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="book-card-skeleton">
                  <div className="book-card-skeleton-cover" />
                  <div className="book-card-skeleton-line book-card-skeleton-line--short" />
                  <div className="book-card-skeleton-line" />
                  <div className="book-card-skeleton-line book-card-skeleton-line--med" />
                </div>
              ))}
            </div>
          </section>
        )
      ) : books.length === 0 ? (
        <section className="card">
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
        </section>
      ) : effectiveViewMode === 'table' ? (
        <section className="card">
          <div className="section-heading">
            <h2 className="card-title">
              {category ? `${category} Books` : 'Catalog'}
            </h2>
            <span className="result-count">
              {books.length} result{books.length === 1 ? '' : 's'}
            </span>
          </div>
          <BookTable books={books} isAdmin={isAdmin} />
        </section>
      ) : !hasActiveFilters ? (
        <div className="shelf-stack">
          <div className="catalog-summary-strip">
            <span className="catalog-summary-text">
              Showing <strong>{books.length}</strong>{' '}
              {books.length === 1 ? 'book' : 'books'} across{' '}
              <strong>{shelves.length}</strong>{' '}
              {shelves.length === 1 ? 'category' : 'categories'}
            </span>
            <span className="catalog-summary-meta">
              {inStockCount} in stock
            </span>
          </div>

          {shelves.map((shelf) => (
            <BookShelfRow
              key={shelf.category}
              category={shelf.category}
              books={shelf.books}
              isAdmin={isAdmin}
              onSelectCategory={openCategoryFromShelf}
            />
          ))}
        </div>
      ) : (
        <section className="card">
          <div className="section-heading">
            <div className="section-heading-left">
              <h2 className="card-title">
                {category ? `${category} Books` : 'Search Results'}
              </h2>
              <span className="result-count">
                {books.length} result{books.length === 1 ? '' : 's'}
              </span>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={clearAllFilters}
            >
              All shelves
            </button>
          </div>

          <div className="book-grid">
            {books.map((book) => (
              <BookCard
                key={book.isbn}
                book={book}
                isAdmin={isAdmin}
                variant="grid"
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
