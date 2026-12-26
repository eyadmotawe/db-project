import { Link } from 'react-router-dom';
import AddToCartButton from '../../features/cart/AddToCartButton.jsx';
import BookCover from './BookCover.jsx';

function formatPriceParts(price) {
  const numeric = Number(price);
  if (!Number.isFinite(numeric)) {
    return { whole: '0', cents: '00' };
  }
  const [whole, cents] = numeric.toFixed(2).split('.');
  return { whole, cents };
}

export default function BookCard({ book, isAdmin = false, variant = 'grid' }) {
  const { whole, cents } = formatPriceParts(book.price);
  const stockQty = Number(book.stock_qty ?? 0);
  const threshold = Number(book.threshold ?? 0);
  const isOutOfStock = !book.available || stockQty <= 0;
  const isLowStock = !isOutOfStock && stockQty < threshold;

  const authorsLabel =
    Array.isArray(book.authors) && book.authors.length > 0
      ? book.authors.join(', ')
      : 'Unknown author';

  const stockBadgeClass = isOutOfStock
    ? 'status-pill--muted'
    : isLowStock
      ? 'status-pill--warning'
      : 'status-pill--success';

  const stockBadgeText = isOutOfStock
    ? 'Out of stock'
    : isLowStock
      ? `Low stock (${stockQty})`
      : `In stock (${stockQty})`;

  return (
    <article
      className={`book-card ${variant === 'shelf' ? 'book-card--shelf' : ''} ${
        isOutOfStock ? 'book-card--unavailable' : ''
      }`}
    >
      <div className="book-card-stage">
        <BookCover book={book} size="card" />
        {isOutOfStock && (
          <span className="book-card-ribbon book-card-ribbon--muted">
            Out of stock
          </span>
        )}
        {!isOutOfStock && isAdmin && isLowStock && (
          <span className="book-card-ribbon book-card-ribbon--warning">
            Low stock
          </span>
        )}
      </div>

      <div className="book-card-body">
        <div className="book-card-meta-row">
          <span className="category-tag">{book.category}</span>
          <span className="book-card-year">{book.publication_year}</span>
        </div>

        <h3 className="book-card-title" title={book.title}>
          {book.title}
        </h3>

        <p className="book-card-authors" title={authorsLabel}>
          by {authorsLabel}
        </p>

        <p className="book-card-publisher" title={`${book.publisher_name} · ${book.isbn}`}>
          {book.publisher_name}
        </p>

        <div className="book-card-footer">
          <div className="book-card-price-row">
            <span className="book-price" aria-label={`Price $${whole}.${cents}`}>
              <span className="book-price-symbol">$</span>
              <span className="book-price-whole">{whole}</span>
              <span className="book-price-cents">.{cents}</span>
            </span>

            <span className={`status-pill status-pill--xs ${stockBadgeClass}`}>
              {stockBadgeText}
            </span>
          </div>

          <div className="book-card-isbn">ISBN {book.isbn}</div>

          {isAdmin ? (
            <Link
              className="btn btn--secondary btn--sm btn--full book-card-action"
              to={`/admin/books/${encodeURIComponent(book.isbn)}/edit`}
            >
              Edit / Stock
            </Link>
          ) : (
            <AddToCartButton
              isbn={book.isbn}
              available={!isOutOfStock}
              className="btn--full book-card-action"
            />
          )}
        </div>
      </div>
    </article>
  );
}
