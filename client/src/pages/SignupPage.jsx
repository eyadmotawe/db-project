import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthAside from '../components/AuthAside.jsx';
import { BrandLogoIcon } from '../components/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateSignupForm } from '../utils/validation.js';

const INITIAL_FORM = {
  first_name: '',
  last_name: '',
  username: '',
  email: '',
  phone: '',
  shipping_address: '',
  password: '',
  confirm_password: '',
};

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (formError) setFormError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const clientErrors = validateSignupForm(form);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setFormError('Please fix the highlighted fields below.');
      return;
    }

    setSubmitting(true);
    try {
      const { confirm_password: _unused, ...payload } = form;
      await signup(payload);
      navigate('/books', { replace: true });
    } catch (err) {
      if (err.fields) {
        setFieldErrors(err.fields);
      } else if (err.status === 409) {
        if (/email/i.test(err.message)) {
          setFieldErrors({ email: err.message });
        } else if (/username/i.test(err.message)) {
          setFieldErrors({ username: err.message });
        }
      }
      setFormError(err.message || 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <main className="auth-main">
        <div className="auth-card auth-card--wide">
          <div className="auth-brand">
            <Link to="/login" className="brand">
              <span className="brand-mark">
                <BrandLogoIcon />
              </span>
              <span>BookBase</span>
            </Link>
          </div>

          <h1 className="auth-title">Create customer account</h1>
          <p className="auth-subtitle">
            Register once to browse books, manage your cart, and track orders.
          </p>

          {formError && (
            <div className="alert alert--error" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="signup-first-name">
                  First Name
                </label>
                <input
                  id="signup-first-name"
                  name="first_name"
                  type="text"
                  className={`form-input ${fieldErrors.first_name ? 'form-input--error' : ''}`}
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="Jane"
                  autoComplete="given-name"
                />
                {fieldErrors.first_name && (
                  <span className="field-error">{fieldErrors.first_name}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-last-name">
                  Last Name
                </label>
                <input
                  id="signup-last-name"
                  name="last_name"
                  type="text"
                  className={`form-input ${fieldErrors.last_name ? 'form-input--error' : ''}`}
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="Doe"
                  autoComplete="family-name"
                />
                {fieldErrors.last_name && (
                  <span className="field-error">{fieldErrors.last_name}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-username">
                  Username
                </label>
                <input
                  id="signup-username"
                  name="username"
                  type="text"
                  className={`form-input ${fieldErrors.username ? 'form-input--error' : ''}`}
                  value={form.username}
                  onChange={handleChange}
                  placeholder="jane.doe"
                  autoComplete="username"
                />
                {fieldErrors.username && (
                  <span className="field-error">{fieldErrors.username}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-email">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  className={`form-input ${fieldErrors.email ? 'form-input--error' : ''}`}
                  value={form.email}
                  onChange={handleChange}
                  placeholder="jane@example.com"
                  autoComplete="email"
                />
                {fieldErrors.email && (
                  <span className="field-error">{fieldErrors.email}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-phone">
                  Phone Number
                </label>
                <input
                  id="signup-phone"
                  name="phone"
                  type="tel"
                  className={`form-input ${fieldErrors.phone ? 'form-input--error' : ''}`}
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+20 101 234 5678"
                  autoComplete="tel"
                />
                {fieldErrors.phone && (
                  <span className="field-error">{fieldErrors.phone}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-address">
                  Shipping Address
                </label>
                <input
                  id="signup-address"
                  name="shipping_address"
                  type="text"
                  className={`form-input ${fieldErrors.shipping_address ? 'form-input--error' : ''}`}
                  value={form.shipping_address}
                  onChange={handleChange}
                  placeholder="123 El-Horreya Rd, Alexandria"
                  autoComplete="street-address"
                />
                {fieldErrors.shipping_address && (
                  <span className="field-error">{fieldErrors.shipping_address}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-password">
                  Password
                </label>
                <div className="password-wrap">
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-input ${fieldErrors.password ? 'form-input--error' : ''}`}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 8 chars, letters &amp; digits"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <span className="field-error">{fieldErrors.password}</span>
                ) : (
                  <span className="field-hint">
                    Min 8 characters with at least one letter and one number.
                  </span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="signup-confirm-password">
                  Confirm Password
                </label>
                <input
                  id="signup-confirm-password"
                  name="confirm_password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-input ${fieldErrors.confirm_password ? 'form-input--error' : ''}`}
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                />
                {fieldErrors.confirm_password && (
                  <span className="field-error">{fieldErrors.confirm_password}</span>
                )}
              </div>
            </div>

            <div style={{ marginTop: '1.35rem' }}>
              <button
                type="submit"
                className="btn btn--primary btn--full"
                disabled={submitting}
              >
                {submitting ? 'Creating account...' : 'Create Account'}
              </button>
            </div>
          </form>

          <p className="auth-footer">
            Already registered?{' '}
            <Link to="/login" className="auth-link">
              Sign in
            </Link>
          </p>
        </div>
      </main>

      <AuthAside />
    </div>
  );
}
