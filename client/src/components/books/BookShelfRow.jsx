import { useCallback, useEffect, useRef, useState } from 'react';
import { getCategoryMeta } from '../../utils/bookCover.js';
import { ChevronLeftIcon, ChevronRightIcon } from '../Icons.jsx';
import BookCard from './BookCard.jsx';

export default function BookShelfRow({
  category,
  books,
  isAdmin = false,
  onSelectCategory,
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const meta = getCategoryMeta(category);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;

    updateScrollState();

    const handleScroll = () => updateScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(el);
    } else {
      window.addEventListener('resize', updateScrollState);
    }

    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateScrollState);
      }
    };
  }, [books.length, updateScrollState]);

  function scrollShelf(direction) {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  return (
    <section
      className="card book-shelf"
      aria-labelledby={`shelf-heading-${category}`}
    >
      <div className="book-shelf-header">
        <div className="book-shelf-heading">
          <span
            className="book-shelf-accent"
            style={{ backgroundColor: meta.accent }}
            aria-hidden="true"
          />
          <div>
            <div className="book-shelf-title-row">
              <h2 id={`shelf-heading-${category}`} className="book-shelf-title">
                {category}
              </h2>
              <span className="book-shelf-count">
                {books.length} {books.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            <p className="book-shelf-subtitle">{meta.tagline}</p>
          </div>
        </div>

        <div className="book-shelf-controls">
          {(canScrollLeft || canScrollRight) && (
            <div className="shelf-nav-group" aria-label={`Scroll ${category} books`}>
              <button
                type="button"
                className="shelf-nav-btn"
                aria-label={`Scroll ${category} left`}
                onClick={() => scrollShelf(-1)}
                disabled={!canScrollLeft}
              >
                <ChevronLeftIcon size={17} />
              </button>
              <button
                type="button"
                className="shelf-nav-btn"
                aria-label={`Scroll ${category} right`}
                onClick={() => scrollShelf(1)}
                disabled={!canScrollRight}
              >
                <ChevronRightIcon size={17} />
              </button>
            </div>
          )}

          <button
            type="button"
            className="shelf-see-all"
            onClick={() => onSelectCategory(category)}
          >
            See all
            <ChevronRightIcon size={15} />
          </button>
        </div>
      </div>

      <div className="book-shelf-viewport">
        <div
          ref={trackRef}
          className="book-shelf-track"
          role="list"
          aria-label={`${category} books`}
        >
          {books.map((book) => (
            <div key={book.isbn} className="book-shelf-item" role="listitem">
              <BookCard book={book} isAdmin={isAdmin} variant="shelf" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
