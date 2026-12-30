import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import BooksPage from './pages/BooksPage.jsx';
import BookFormPage from './pages/BookFormPage.jsx';
import PublishersPage from './pages/PublishersPage.jsx';
import PublisherOrdersPage from './pages/PublisherOrdersPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';
import CartPage from './features/cart/CartPage.jsx';
import CheckoutPage from './features/cart/CheckoutPage.jsx';
import OrdersPage from './features/cart/OrdersPage.jsx';
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 9999,
            padding: '8px 16px',
            background: '#2563eb',
            color: '#ffffff',
            textAlign: 'center',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: '0 -2px 10px rgba(15, 23, 42, 0.15)',
          }}
        >
          This is dummy PR 2
        </div>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/books" element={<BooksPage />} />

              <Route element={<ProtectedRoute role="customer" />}>
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/orders" element={<OrdersPage />} />
              </Route>

              <Route element={<ProtectedRoute role="admin" />}>
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/books/new" element={<BookFormPage />} />
                <Route path="/admin/books/:isbn/edit" element={<BookFormPage edit />} />
                <Route path="/admin/publishers" element={<PublishersPage />} />
                <Route path="/admin/publisher-orders" element={<PublisherOrdersPage />} />
                <Route path="/admin/reports" element={<ReportsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/books" replace />} />
          <Route path="*" element={<Navigate to="/books" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}