import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  BrandLogoIcon,
  BuildingIcon,
  CartIcon,
  ChartIcon,
  CloseIcon,
  DiscoverIcon,
  LogoutIcon,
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
  { to: '/books', label: 'Catalog & Search', icon: DiscoverIcon },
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
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  const navLinks = isAdmin ? ADMIN_LINKS : CUSTOMER_LINKS;

  function handleSearchSubmit(e) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/books?q=${encodeURIComponent(trimmed)}` : '/books');
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    navigate('/login', { replace: true });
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
          <span className="sidebar-section-label">
            {isAdmin ? 'Admin Console' : 'Storefront'}
          </span>
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/books' || to === '/admin'}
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

          <button
            type="button"
            className="nav-item nav-item--danger"
            onClick={handleLogout}
            disabled={loggingOut}
          >
            <span className="nav-item-icon">
              <LogoutIcon />
            </span>
            <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
          </button>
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
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your favourite books..."
                aria-label="Search books"
              />
            </form>
          </div>

          <div className="topbar-right">
            <span
              className={`role-badge ${
                isAdmin ? 'role-badge--admin' : 'role-badge--customer'
              }`}
            >
              {isAdmin ? 'Admin' : 'Customer'}
            </span>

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