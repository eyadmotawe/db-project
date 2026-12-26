import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import SlicePlaceholderPage from './pages/SlicePlaceholderPage.jsx';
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
                {/* Declared first, so these take precedence over the placeholders below. */}
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route
                  path="/cart"
                  element={
                    <SlicePlaceholderPage
                      title="Shopping Cart"
                      subtitle="Review selected books, individual prices, and cart totals."
                      owner="Member 3 — Cart, Checkout & Order History"
                      endpoints={['GET /api/cart', 'POST /api/cart', 'PATCH /api/cart/:isbn', 'DELETE /api/cart/:isbn']}
                    />
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <SlicePlaceholderPage
                      title="Checkout"
                      subtitle="Validate credit card details and complete your order."
                      owner="Member 3 — Cart, Checkout & Order History"
                      endpoints={['POST /api/cart/checkout']}
                    />
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <SlicePlaceholderPage
                      title="Past Orders"
                      subtitle="View your completed order history and line item details."
                      owner="Member 3 — Cart, Checkout & Order History"
                      endpoints={['GET /api/orders']}
                    />
                  }
                />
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