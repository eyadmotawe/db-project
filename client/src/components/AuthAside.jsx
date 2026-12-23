import { BrandLogoIcon } from './Icons.jsx';

const CATEGORIES = ['Science', 'Art', 'Religion', 'History', 'Geography'];

export default function AuthAside() {
  return (
    <aside className="auth-aside" aria-label="BookBase overview">
      <div>
        <div className="brand brand--light" style={{ marginBottom: '2.5rem' }}>
          <span className="brand-mark">
            <BrandLogoIcon />
          </span>
          <span>BookBase</span>
        </div>

        <span className="auth-aside-badge">Online Bookstore Platform</span>
        <h2>Discover, manage, and order books in one workspace.</h2>
        <p>
          Browse titles across five curated categories, track real-time stock
          availability, manage your cart, and view past orders seamlessly.
        </p>

        <ul className="auth-feature-list">
          <li>
            <span className="auth-feature-dot" />
            <span>Instant search by ISBN, title, author, publisher, or category</span>
          </li>
          <li>
            <span className="auth-feature-dot" />
            <span>Persistent database-backed shopping cart &amp; order history</span>
          </li>
          <li>
            <span className="auth-feature-dot" />
            <span>Role-based workspace for customers and store administrators</span>
          </li>
        </ul>
      </div>

      <div>
        <span className="profile-meta-label" style={{ marginBottom: '0.65rem' }}>
          Supported Categories
        </span>
        <div className="pill-row">
          {CATEGORIES.map((category) => (
            <span key={category} className="pill pill--navy">
              {category}
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}
