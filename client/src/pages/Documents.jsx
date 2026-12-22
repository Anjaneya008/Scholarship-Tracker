import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';
import { formatDate } from '../utils/dates.js';

function Status({ doc }) {
  if (doc.status === 'expired') {
    return <span className="badge badge-red">Expired on {formatDate(doc.expiresOn)}. Renew it.</span>;
  }
  if (doc.status === 'expiring') {
    return (
      <span className="badge badge-red">
        Expires in {doc.daysLeft} day{doc.daysLeft === 1 ? '' : 's'}
      </span>
    );
  }
  return (
    <span className="badge badge-green">
      {doc.expiresOn ? `Ready, valid until ${formatDate(doc.expiresOn)}` : 'Ready'}
    </span>
  );
}

export default function Documents() {
  const [catalog, setCatalog] = useState([]);
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');

  const load = async () => {
    try {
      const res = await api.get('/documents');
      setCatalog(res.data.catalog);
      setDocs(res.data.documents);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (fn) => {
    setError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const byKey = useMemo(() => new Map(docs.map((d) => [d.key, d])), [docs]);
  const custom = docs.filter((d) => d.custom);

  const count = (status) => docs.filter((d) => d.status === status).length;
  const dateValue = (d) => (d.expiresOn ? String(d.expiresOn).slice(0, 10) : '');

  const addCustom = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    act(async () => {
      await api.post('/documents', { name: newName, expiresOn: newDate || null });
      setNewName('');
      setNewDate('');
    });
  };

  return (
    <div>
      <h2>My documents</h2>
      <p className="muted">
        Tick the documents you already have, so you can see which scholarships you can apply for right away. We only
        keep the name and an optional expiry date. We never store the document itself or its number.
      </p>

      {docs.length > 0 && (
        <p className="alert alert-info">
          {count('ready')} ready · {count('expiring')} expiring soon · {count('expired')} expired
        </p>
      )}
      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      <div className="doc-grid">
        {catalog.map((c) => {
          const d = byKey.get(c.key);
          return (
            <div key={c.key} className={`card doc-card ${d ? 'have' : ''}`}>
              <label className="doc-title">
                <input
                  type="checkbox"
                  checked={!!d}
                  onChange={() =>
                    act(() => (d ? api.delete(`/documents/${c.key}`) : api.put(`/documents/${c.key}`, {})))
                  }
                />
                <span>{c.name}</span>
              </label>

              {d && (
                <>
                  <label className="doc-expiry small muted">
                    {c.mayExpire ? 'Valid until (check the date on yours)' : 'Valid until (optional)'}
                    <input
                      type="date"
                      value={dateValue(d)}
                      onChange={(e) => act(() => api.put(`/documents/${c.key}`, { expiresOn: e.target.value || null }))}
                    />
                  </label>
                  <Status doc={d} />
                </>
              )}
            </div>
          );
        })}
      </div>

      <h3 style={{ marginTop: '1.5rem' }}>Other documents</h3>
      <p className="muted small">
        Add anything else a scholarship asks for. If it matches a common document, it appears in the list above.
      </p>

      {custom.map((d) => (
        <div key={d.key} className="card doc-card have">
          <div className="row-between">
            <strong>{d.name}</strong>
            <button className="btn btn-danger btn-sm" onClick={() => act(() => api.delete(`/documents/${d.key}`))}>
              Remove
            </button>
          </div>
          <label className="doc-expiry small muted">
            Valid until (optional)
            <input
              type="date"
              value={dateValue(d)}
              onChange={(e) => act(() => api.put(`/documents/${d.key}`, { expiresOn: e.target.value || null }))}
            />
          </label>
          <Status doc={d} />
        </div>
      ))}

      <form className="form doc-add" onSubmit={addCustom}>
        <input
          type="text"
          placeholder="e.g. Letter from my college principal"
          value={newName}
          maxLength={60}
          onChange={(e) => setNewName(e.target.value)}
        />
        <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
        <button className="btn btn-primary btn-sm" disabled={!newName.trim()}>Add</button>
      </form>
    </div>
  );
}