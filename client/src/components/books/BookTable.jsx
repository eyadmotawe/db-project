import { Link } from 'react-router-dom';
import AddToCartButton from '../../features/cart/AddToCartButton.jsx';
import BookCover from './BookCover.jsx';

export default function BookTable({ books, isAdmin = false }) {
  return (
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
            {isAdmin ? <th>Manage</th> : <th>Cart</th>}
          </tr>
        </thead>
        <tbody>
          {books.map((book) => {
            const stockQty = Number(book.stock_qty ?? 0);
            const threshold = Number(book.threshold ?? 0);
            const isLowStock = book.available && stockQty < threshold;

            return (
              <tr key={book.isbn}>
                <td>
                  <div className="book-table-cell">
                    <BookCover book={book} size="thumb" />
                    <div className="book-table-info">
                      <div className="book-cell-title">{book.title}</div>
                      <div className="book-cell-meta">
                        {book.isbn} · {book.publication_year}
                      </div>
                    </div>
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
                      !book.available
                        ? 'status-pill--muted'
                        : isLowStock
                          ? 'status-pill--warning'
                          : 'status-pill--success'
                    }`}
                  >
                    {book.available
                      ? `In stock (${stockQty})`
                      : 'Out of stock'}
                  </span>
                </td>
                {isAdmin ? (
                  <td>
                    <Link
                      className="table-action-link"
                      to={`/admin/books/${encodeURIComponent(book.isbn)}/edit`}
                    >
                      Edit / Stock
                    </Link>
                  </td>
                ) : (
                  <td>
                    <AddToCartButton isbn={book.isbn} available={book.available} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
