import { useEffect, useMemo, useState } from 'react';
import ScholarshipCard from '../components/ScholarshipCard.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { CATEGORY_TAGS, getTags } from '../utils/tags.js';

export default function Browse() {
  const [items, setItems] = useState([]);
  const [tag, setTag] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/scholarships')
      .then((res) => setItems(res.data.scholarships))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (s, status) => {
    try {
      if (status) await api.put(`/applications/${s._id}`, { status });
      else await api.delete(`/applications/${s._id}`);
      setItems((prev) => prev.map((x) => (x._id === s._id ? { ...x, savedStatus: status } : x)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const counts = useMemo(() => {
    const map = {};
    items.forEach((i) => getTags(i).forEach((t) => { map[t] = (map[t] || 0) + 1; }));
    return map;
  }, [items]);

  const courseTags = Object.keys(counts).filter((t) => !CATEGORY_TAGS.includes(t)).sort();
  const categoryTags = CATEGORY_TAGS.filter((t) => counts[t]);

  const visible = useMemo(() => {
    let list = tag === 'all' ? items : items.filter((i) => getTags(i).includes(tag));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((i) => [i.name, i.provider, i.description].join(' ').toLowerCase().includes(q));
    return list;
  }, [items, tag, search]);

  const chip = (value, label, count) => (
    <button key={value} className={`tab ${tag === value ? 'active' : ''}`} onClick={() => setTag(value)}>
      {label} {count !== undefined && <span className="muted">({count})</span>}
    </button>
  );

  return (
    <div>
      <h2>Browse scholarships</h2>
      <p className="muted">Explore everything we track, grouped by who it is for.</p>

      <div className="filters">
        <input className="filter-search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {!loading && items.length > 0 && (
        <>
          <div className="tabs wrap">
            {chip('all', 'All', items.length)}
            {categoryTags.map((t) => chip(t, t, counts[t]))}
          </div>
          {courseTags.length > 0 && (
            <div className="tabs wrap">
              <span className="muted small">By course:</span>
              {courseTags.map((t) => chip(t, t, counts[t]))}
            </div>
          )}
        </>
      )}

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="alert alert-error">{error}</p>}
      {!loading && !error && visible.length === 0 && <p className="card center muted">Nothing here yet.</p>}

      <div className="grid-2">
        {visible.map((s) => (
          <ScholarshipCard key={s._id} scholarship={s} onStatusChange={handleStatusChange} />
        ))}
      </div>
    </div>
  );
}