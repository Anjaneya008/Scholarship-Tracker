import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ScholarshipCard from '../components/ScholarshipCard.jsx';
import api, { getErrorMessage } from '../services/api.js';

const COLUMNS = [
  { key: 'saved', label: '⭐ Saved' },
  { key: 'applied', label: '📨 Applied' },
  { key: 'won', label: '🏆 Won' },
  { key: 'rejected', label: 'Not selected' },
];

export default function Applications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/applications')
      .then((res) => setItems(res.data.scholarships))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (s, status) => {
    try {
      if (status) {
        await api.put(`/applications/${s._id}`, { status });
        setItems((prev) => prev.map((x) => (x._id === s._id ? { ...x, savedStatus: status } : x)));
      } else {
        await api.delete(`/applications/${s._id}`);
        setItems((prev) => prev.filter((x) => x._id !== s._id));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <h2>My applications</h2>
      <p className="muted">Track every scholarship you saved, from saved to applied to won.</p>

      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      {!loading && items.length === 0 && (
        <div className="card center">
          <p>You haven't saved any scholarships yet.</p>
          <p className="muted small">
            Press <strong>☆ Save</strong> on a scholarship in your <Link to="/dashboard">dashboard</Link>.
          </p>
        </div>
      )}

      {COLUMNS.map((col) => {
        const group = items.filter((i) => i.savedStatus === col.key);
        if (group.length === 0) return null;
        return (
          <section key={col.key} className="status-section">
            <h3>
              {col.label} <span className="muted">({group.length})</span>
            </h3>
            <div className="grid-2">
              {group.map((s) => (
                <ScholarshipCard key={s._id} scholarship={s} onStatusChange={handleStatusChange} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}