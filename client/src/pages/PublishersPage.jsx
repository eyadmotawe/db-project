import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client.js';

const EMPTY = { name: '', publisher_address: '', phone: '' };

export default function PublishersPage() {
  const [publishers, setPublishers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      setPublishers(await apiFetch('/publishers'));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await apiFetch('/publishers', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(EMPTY);
      setMessage('Publisher added successfully.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Publishers</h1>
          <p className="page-subtitle">View registered publishers and add new ones.</p>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {message && <div className="alert alert--success">{message}</div>}

      <form className="card" onSubmit={submit}>
        <h2 className="card-title">Add Publisher</h2>
        <div className="form-grid">
          <label className="form-field"><span className="form-label">Publisher name</span><input className="form-input" name="name" value={form.name} onChange={change} required /></label>
          <label className="form-field"><span className="form-label">Phone</span><input className="form-input" name="phone" value={form.phone} onChange={change} required /></label>
          <label className="form-field form-field--full"><span className="form-label">Address</span><input className="form-input" name="publisher_address" value={form.publisher_address} onChange={change} required /></label>
        </div>
        <div className="form-actions">
          <button className="btn btn--primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add Publisher'}</button>
        </div>
      </form>

      <section className="card" style={{ marginTop: '1rem' }}>
        <h2 className="card-title">Registered Publishers</h2>
        {publishers.length === 0 ? <p>No publishers registered yet.</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Address</th><th>Phone</th></tr></thead>
              <tbody>
                {publishers.map((publisher) => (
                  <tr key={publisher.publisher_id}>
                    <td>{publisher.name}</td>
                    <td>{publisher.publisher_address}</td>
                    <td>{publisher.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
