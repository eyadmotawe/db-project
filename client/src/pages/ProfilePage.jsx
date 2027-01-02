import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { validateProfileForm } from '../utils/validation.js';

function getInitials(user) {
  if (!user) return '?';
  const first = user.first_name?.[0] || '';
  const last = user.last_name?.[0] || '';
  return (first + last || user.username?.[0] || '?').toUpperCase();
}

export default function ProfilePage() {
  const { user, isAdmin, updateProfile } = useAuth();

  const [profileForm, setProfileForm] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone: '',
    shipping_address: '',
  });
  const [profileFieldErrors, setProfileFieldErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        username: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
        shipping_address: user.shipping_address || '',
      });
    }
  }, [user]);

  function handleProfileChange(e) {
    const { name, value } = e.target;
    setProfileForm((prev) => ({ ...prev, [name]: value }));
    if (profileFieldErrors[name]) {
      setProfileFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (profileError) setProfileError('');
    if (profileSuccess) setProfileSuccess('');
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const clientErrors = validateProfileForm(profileForm);
    if (Object.keys(clientErrors).length > 0) {
      setProfileFieldErrors(clientErrors);
      setProfileError('Please fix the highlighted fields below.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      setProfileFieldErrors({});
      setProfileSuccess('Personal information updated locally.');
    } catch (err) {
      if (err.fields) {
        setProfileFieldErrors(err.fields);
      }
      setProfileError(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile &amp; Settings</h1>
          <p className="page-subtitle">
            Manage demo profile details and shipping address (in-memory only, no login or database required).
          </p>
        </div>
      </div>

      <div className="split-grid">
        <div className="stack">
          <section className="card">
            <h2 className="card-title">Personal Information</h2>
            <p className="card-subtitle">
              Keep your contact details and shipping address up to date.
            </p>

            {profileError && (
              <div className="alert alert--error" role="alert">
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div className="alert alert--success" role="status">
                {profileSuccess}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} noValidate>
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label" htmlFor="profile-first-name">
                    First Name
                  </label>
                  <input
                    id="profile-first-name"
                    name="first_name"
                    type="text"
                    className={`form-input ${
                      profileFieldErrors.first_name ? 'form-input--error' : ''
                    }`}
                    value={profileForm.first_name}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.first_name && (
                    <span className="field-error">{profileFieldErrors.first_name}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="profile-last-name">
                    Last Name
                  </label>
                  <input
                    id="profile-last-name"
                    name="last_name"
                    type="text"
                    className={`form-input ${
                      profileFieldErrors.last_name ? 'form-input--error' : ''
                    }`}
                    value={profileForm.last_name}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.last_name && (
                    <span className="field-error">{profileFieldErrors.last_name}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="profile-username">
                    Username
                  </label>
                  <input
                    id="profile-username"
                    name="username"
                    type="text"
                    className={`form-input ${
                      profileFieldErrors.username ? 'form-input--error' : ''
                    }`}
                    value={profileForm.username}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.username && (
                    <span className="field-error">{profileFieldErrors.username}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="profile-email">
                    Email Address
                  </label>
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    className={`form-input ${
                      profileFieldErrors.email ? 'form-input--error' : ''
                    }`}
                    value={profileForm.email}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.email && (
                    <span className="field-error">{profileFieldErrors.email}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="profile-phone">
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    name="phone"
                    type="tel"
                    className={`form-input ${
                      profileFieldErrors.phone ? 'form-input--error' : ''
                    }`}
                    value={profileForm.phone}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.phone && (
                    <span className="field-error">{profileFieldErrors.phone}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="profile-address">
                    Shipping Address
                  </label>
                  <input
                    id="profile-address"
                    name="shipping_address"
                    type="text"
                    className={`form-input ${
                      profileFieldErrors.shipping_address ? 'form-input--error' : ''
                    }`}
                    value={profileForm.shipping_address}
                    onChange={handleProfileChange}
                  />
                  {profileFieldErrors.shipping_address && (
                    <span className="field-error">
                      {profileFieldErrors.shipping_address}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="navy-panel">
          <div className="profile-summary-top">
            <div className="avatar avatar--lg">{getInitials(user)}</div>
            <h2 className="profile-summary-name">
              {user?.first_name} {user?.last_name}
            </h2>
            <p className="profile-summary-handle">@{user?.username}</p>
            <span className="pill pill--navy">
              {isAdmin ? 'Admin View' : 'Customer View'}
            </span>
          </div>

          <div className="profile-meta">
            <div>
              <span className="profile-meta-label">Email</span>
              <span className="profile-meta-value">{user?.email}</span>
            </div>
            <div>
              <span className="profile-meta-label">Phone</span>
              <span className="profile-meta-value">{user?.phone}</span>
            </div>
            <div>
              <span className="profile-meta-label">Shipping Address</span>
              <span className="profile-meta-value">{user?.shipping_address}</span>
            </div>
          </div>

          <Link to="/books" className="btn btn--primary btn--full">
            Browse Books
          </Link>
        </aside>
      </div>
    </div>
  );
}
