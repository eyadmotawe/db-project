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
                      endpoints={['POST /api/checkout']}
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
                <Route path="/admin/books/new" element={<BookFormPage />} />
                <Route path="/admin/books/:isbn/edit" element={<BookFormPage edit />} />
                <Route path="/admin/publishers" element={<PublishersPage />} />

                <Route
                  path="/admin/publisher-orders"
                  element={
                    <SlicePlaceholderPage
                      title="Publisher Orders"
                      subtitle="Review and confirm pending replenishment orders."
                      owner="Member 4 — Publisher Orders, Reports & QA"
                      endpoints={['GET /api/publisher-orders', 'PATCH /api/publisher-orders/:id/confirm']}
                    />
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <SlicePlaceholderPage
                      title="System Reports"
                      subtitle="Sales totals, top customers, top books by category, and replenishment reports."
                      owner="Member 4 — Publisher Orders, Reports & QA"
                      endpoints={['GET /api/reports/sales', 'GET /api/reports/top-customers', 'GET /api/reports/top-books', 'GET /api/reports/book-orders/:isbn', 'GET /api/reports/pending-orders']}
                    />
                  }
                />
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
