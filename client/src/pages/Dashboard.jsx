import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ScholarshipCard from '../components/ScholarshipCard.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { daysLeft } from '../utils/dates.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('matched'); // 'matched' | 'all'
  const [search, setSearch] = useState('');
  const [closing, setClosing] = useState('any'); // 'any' | '7' | '30'
  const [sort, setSort] = useState('deadline'); // 'deadline' | 'name'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const profileEmpty = !Object.values(user.profile || {}).some(Boolean);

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

  const stats = useMemo(() => {
    const matched = items.filter((i) => i.matched);
    return {
      matched: matched.length,
      closingSoon: matched.filter((i) => i.deadline && daysLeft(i.deadline) <= 7).length,
      saved: items.filter((i) => i.savedStatus).length,
    };
  }, [items]);

  const visible = useMemo(() => {
    let list = tab === 'matched' ? items.filter((i) => i.matched) : items;

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((i) =>
        [i.name, i.provider, i.description].join(' ').toLowerCase().includes(q)
      );
    }

    if (closing !== 'any') {
      list = list.filter((i) => i.deadline && daysLeft(i.deadline) <= Number(closing));
    }

    return [...list].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline) - new Date(b.deadline);
    });
  }, [items, tab, search, closing, sort]);

  return (
    <div>
      <h2>Hi {user.name} 👋</h2>

      {profileEmpty && (
        <p className="alert alert-info">
          Your profile is empty, so everything matches you. <Link to="/onboarding">Set up your profile</Link> to
          get only the scholarships that fit you.
        </p>
      )}

      <div className="stats">
        <div className="card stat">
          <span className="stat-number">{stats.matched}</span>
          <span className="muted small">Matched for you</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{stats.closingSoon}</span>
          <span className="muted small">Closing in 7 days</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{stats.saved}</span>
          <span className="muted small">Saved / tracking</span>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'matched' ? 'active' : ''}`} onClick={() => setTab('matched')}>
          Matched for me
        </button>
        <button className={`tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
          All upcoming
        </button>
      </div>

      <div className="filters">
        <input
          className="filter-search"
          placeholder="Search scholarships..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={closing} onChange={(e) => setClosing(e.target.value)}>
          <option value="any">Any deadline</option>
          <option value="7">Closing in 7 days</option>
          <option value="30">Closing in 30 days</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="deadline">Sort: nearest deadline</option>
          <option value="name">Sort: name</option>
        </select>
      </div>

      {loading && <p className="muted">Loading scholarships...</p>}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && !error && visible.length === 0 && (
        <div className="card center">
          {items.length === 0 ? (
            <>
              <p>No scholarships in the database yet.</p>
              <p className="muted small">
                Check the <Link to="/sources">Sources</Link> page for errors, or run <code>npm run seed:demo</code> on
                the server to load sample data.
              </p>
            </>
          ) : (
            <p className="muted">Nothing matches your filters. Try "All upcoming" or clear the search.</p>
          )}
        </div>
      )}

      <div className="grid-2">
        {visible.map((s) => (
          <ScholarshipCard key={s._id} scholarship={s} onStatusChange={handleStatusChange} />
        ))}
      </div>
    </div>
  );
}