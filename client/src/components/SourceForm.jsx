import { useState } from 'react';
import { getErrorMessage } from '../services/api.js';

export default function SourceForm({ onAdd }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onAdd({ name, url });
      setName('');
      setUrl('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. My College Notice Board" required />
      </label>
      <label>
        Page link (URL)
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." required />
      </label>
      {error && <p className="alert alert-error">{error}</p>}
      <button className="btn btn-primary" disabled={saving}>
        {saving ? 'Adding...' : 'Add link'}
      </button>
    </form>
  );
}