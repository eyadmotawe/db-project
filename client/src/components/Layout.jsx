import { useEffect, useRef, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  BrandLogoIcon,
  BuildingIcon,
  CartIcon,
  ChartIcon,
  CloseIcon,
  DiscoverIcon,
  MenuIcon,
  OrdersIcon,
  PlusBookIcon,
  SearchIcon,
  SettingsIcon,
  TruckIcon,
} from './Icons.jsx';

const CUSTOMER_LINKS = [
  { to: '/books', label: 'Discover', icon: DiscoverIcon },
  { to: '/cart', label: 'Shopping Cart', icon: CartIcon },
  { to: '/orders', label: 'Past Orders', icon: OrdersIcon },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: ChartIcon },
  { to: '/admin/books/new', label: 'Add Book', icon: PlusBookIcon },
  { to: '/admin/publishers', label: 'Publishers', icon: BuildingIcon },
  { to: '/admin/publisher-orders', label: 'Publisher Orders', icon: TruckIcon },
  { to: '/admin/reports', label: 'System Reports', icon: ChartIcon },
];

function getInitials(user) {
  if (!user) return '?';
  const first = user.first_name?.[0] || '';
  const last = user.last_name?.[0] || '';
  return (first + last || user.username?.[0] || '?').toUpperCase();
}

export default function Layout() {
  const { user, isAdmin, setRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isBooksPage = location.pathname === '/books';
  const urlQ = isBooksPage ? searchParams.get('q') || '' : '';

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(urlQ);

  const debounceRef = useRef(null);
  const lastWrittenQRef = useRef(urlQ);
  const wasBooksPageRef = useRef(isBooksPage);

  useEffect(() => {
    const enteredBooksPage = !wasBooksPageRef.current && isBooksPage;
    wasBooksPageRef.current = isBooksPage;

    if (!isBooksPage) return;
    if (enteredBooksPage || urlQ !== lastWrittenQRef.current) {
      lastWrittenQRef.current = urlQ;
      setSearchQuery(urlQ);
    }
  }, [isBooksPage, urlQ]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function syncBooksQuery(value) {
    const trimmed = value.trim();
    lastWrittenQRef.current = trimmed;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (trimmed) {
          next.set('q', trimmed);
        } else {
          next.delete('q');
        }
        return next;
      },
      { replace: true }
    );
  }

  function handleSearchChange(e) {
    const value = e.target.value;
    setSearchQuery(value);

    if (!isBooksPage) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      syncBooksQuery(value);
    }, 250);
  }

  function handleSearchClear() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchQuery('');
    if (isBooksPage) {
      syncBooksQuery('');
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = searchQuery.trim();
    if (isBooksPage) {
      syncBooksQuery(trimmed);
    } else {
      lastWrittenQRef.current = trimmed;
      navigate(trimmed ? `/books?q=${encodeURIComponent(trimmed)}` : '/books');
    }
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'sidebar-backdrop--open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-header">
          <Link to="/books" className="brand" onClick={() => setSidebarOpen(false)}>
            <span className="brand-mark">
              <BrandLogoIcon />
            </span>
            <span>BookBase</span>
          </Link>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <span className="sidebar-section-label">Storefront</span>
          {CUSTOMER_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/books'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item--active' : ''}`
              }
            >
              <span className="nav-item-icon">
                <Icon />
              </span>
              <span>{label}</span>
            </NavLink>
          ))}

          <span className="sidebar-section-label">Admin Console</span>
          {ADMIN_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item--active' : ''}`
              }
            >
              <span className="nav-item-icon">
                <Icon />
              </span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-footer">
          <NavLink
            to="/profile"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item--active' : ''}`
            }
          >
            <span className="nav-item-icon">
              <SettingsIcon />
            </span>
            <span>Profile &amp; Settings</span>
          </NavLink>
        </div>
      </aside>

      <div className="app-main-col">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <MenuIcon />
            </button>

            <form className="topbar-search" onSubmit={handleSearchSubmit}>
              <span className="topbar-search-icon">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search by title, author, ISBN, or publisher..."
                aria-label="Search books"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="topbar-search-clear"
                  aria-label="Clear search"
                  onClick={handleSearchClear}
                >
                  <CloseIcon size={15} />
                </button>
              )}
            </form>
          </div>

          <div className="topbar-right">
            <div className="view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={`view-toggle-btn ${
                  !isAdmin ? 'view-toggle-btn--active' : ''
                }`}
                aria-pressed={!isAdmin}
                onClick={() => setRole('customer')}
              >
                Customer
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${
                  isAdmin ? 'view-toggle-btn--active' : ''
                }`}
                aria-pressed={isAdmin}
                onClick={() => setRole('admin')}
              >
                Admin
              </button>
            </div>

            <Link to="/profile" className="user-chip" title="View profile">
              <span className="avatar">{getInitials(user)}</span>
              <span className="user-chip-name">
                {user?.first_name || user?.username}
              </span>
            </Link>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
