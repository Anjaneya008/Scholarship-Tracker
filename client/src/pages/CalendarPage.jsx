import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { daysLeft, formatDate } from '../utils/dates.js';

const pad = (n) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const urgency = (i) => {
  const d = daysLeft(i.deadline);
  return d < 0 ? 'past' : d <= 7 ? 'urgent' : 'ok';
};

export default function CalendarPage() {
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [scope, setScope] = useState('saved'); // 'saved' | 'matched'
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/scholarships', { params: { includeExpired: true } })
      .then((res) => setItems(res.data.scholarships))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const byDay = useMemo(() => {
    const map = {};
    items
      .filter((i) => i.deadline && (scope === 'saved' ? i.savedStatus : i.matched))
      .forEach((i) => {
        const key = new Date(i.deadline).toISOString().slice(0, 10);
        (map[key] = map[key] || []).push(i);
      });
    return map;
  }, [items, scope]);

  const first = new Date(view.y, view.m, 1).getDay();
  const total = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
  const keyFor = (d) => `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const monthPrefix = `${view.y}-${pad(view.m + 1)}`;
  const monthEvents = Object.entries(byDay)
    .filter(([k]) => k.startsWith(monthPrefix))
    .sort(([a], [b]) => a.localeCompare(b));

  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div>
      <h2>Deadline calendar</h2>

      <div className="cal-head">
        <div className="tabs">
          <button className={`tab ${scope === 'saved' ? 'active' : ''}`} onClick={() => setScope('saved')}>My saved</button>
          <button className={`tab ${scope === 'matched' ? 'active' : ''}`} onClick={() => setScope('matched')}>All matched</button>
        </div>
        <div className="row-between">
          <button className="btn btn-outline btn-sm" onClick={() => move(-1)}>←</button>
          <strong className="cal-title">{MONTHS[view.m]} {view.y}</strong>
          <button className="btn btn-outline btn-sm" onClick={() => move(1)}>→</button>
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p className="muted">Loading...</p>}

      <div className="cal-grid">
        {DAYS.map((d) => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map((d, idx) => {
          if (!d) return <div key={`e${idx}`} className="cal-cell empty" />;
          const events = byDay[keyFor(d)] || [];
          return (
            <div key={d} className={`cal-cell ${keyFor(d) === todayKey ? 'today' : ''}`}>
              <span className="cal-day">{d}</span>
              {events.slice(0, 3).map((i) => (
                <Link key={i._id} to={`/scholarships/${i._id}`} className={`cal-event ${urgency(i)}`} title={i.name}>
                  {i.name}
                </Link>
              ))}
              {events.length > 3 && <span className="muted small">+{events.length - 3} more</span>}
            </div>
          );
        })}
      </div>

      <div className="card cal-list">
        <h3>Deadlines in {MONTHS[view.m]}</h3>
        {monthEvents.length === 0 && (
          <p className="muted small">
            {scope === 'saved' ? 'No saved scholarships have a deadline this month. Save some from your dashboard.' : 'No deadlines this month.'}
          </p>
        )}
        {monthEvents.map(([key, list]) =>
          list.map((i) => (
            <p key={i._id}>
              <span className={`badge ${urgency(i) === 'past' ? 'badge-gray' : urgency(i) === 'urgent' ? 'badge-red' : 'badge-green'}`}>
                {formatDate(i.deadline)}
              </span>{' '}
              <Link to={`/scholarships/${i._id}`}>{i.name}</Link>
            </p>
          ))
        )}
      </div>
    </div>
  );
}