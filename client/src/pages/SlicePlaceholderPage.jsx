import { useSearchParams } from 'react-router-dom';

const CATEGORIES = ['All', 'Science', 'Art', 'Religion', 'History', 'Geography'];

export default function SlicePlaceholderPage({
  title,
  subtitle,
  owner,
  endpoints = [],
  showCategories = false,
}) {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
      </div>

      <section className="card">
        <span className="slice-badge">{owner}</span>
        <h2 className="card-title">Ready for Vertical Slice Integration</h2>
        <p className="card-subtitle" style={{ marginBottom: '1rem' }}>
          This route is wired into the shared BookBase layout and role-based access
          guards. Replace this placeholder when merging {owner}&apos;s UI screen.
        </p>

        {query && (
          <div className="alert alert--success" style={{ marginBottom: '1rem' }}>
            Topbar search query received: <strong>{query}</strong>
          </div>
        )}

        {showCategories && (
          <div className="pill-row" style={{ marginBottom: '1rem' }}>
            {CATEGORIES.map((category, index) => (
              <span
                key={category}
                className={`pill ${index === 0 ? 'pill--active' : ''}`}
              >
                {category}
              </span>
            ))}
          </div>
        )}

        {endpoints.length > 0 && (
          <>
            <strong style={{ fontSize: '0.85rem' }}>Planned API Endpoints</strong>
            <ul className="placeholder-list">
              {endpoints.map((ep) => (
                <li key={ep}>
                  <code>{ep}</code>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
