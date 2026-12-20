import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import SourceForm from '../components/SourceForm.jsx';
import api, { getErrorMessage } from '../services/api.js';

export default function Sources() {
  const { user } = useAuth();
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/sources');
      setSources(res.data.sources);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (data) => {
    await api.post('/sources', data); // errors are shown by SourceForm
    setMessage('Link added. It will be checked in the next run.');
    await load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this link?')) return;
    try {
      await api.delete(`/sources/${id}`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCheckNow = async () => {
    setMessage('');
    setError('');
    try {
      const res = await api.post('/sources/check-now');
      setMessage(res.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const isMine = (s) => s.addedBy && String(s.addedBy) === String(user.id);

  return (
    <div>
      <h2>Sources</h2>
      <p className="muted">
        These are the pages we watch. Official sources are shared with everyone. Links you add are
        only used for your own alerts.
      </p>

      {message && <p className="alert alert-success">{message}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <div className="grid-2 align-start">
        <div>
          <div className="row-between">
            <h3>Watched pages</h3>
            {user.isAdmin && (
              <button className="btn btn-outline btn-sm" onClick={handleCheckNow}>
                Run check now
              </button>
            )}
          </div>

          {loading && <p className="muted">Loading...</p>}

          {sources.map((s) => (
            <div className="card source-item" key={s._id}>
              <div className="row-between">
                <strong>{s.name}</strong>
                <span className={`badge ${s.type === 'official' ? 'badge-green' : 'badge-gray'}`}>
                  {s.type === 'official' ? 'Official' : 'My link'}
                </span>
              </div>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="small break">
                {s.url}
              </a>
              <p className="muted small">
                {s.lastCheckedAt
                  ? `Last checked: ${new Date(s.lastCheckedAt).toLocaleString('en-IN')}`
                  : 'Not checked yet'}
              </p>
              {s.lastSummary && <p className="muted small">{s.lastSummary}</p>}
              {s.lastError && <p className="small error-text">Last error: {s.lastError}</p>}
              {isMine(s) && (
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)}>
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="card">
          <h3>Add your own link</h3>
          <p className="muted small">For example your college notice board or a foundation's scholarship page.</p>
          <SourceForm onAdd={handleAdd} />
        </div>
      </div>
    </div>
  );
}