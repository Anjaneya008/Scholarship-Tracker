import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';
import { formatDate, daysLeft } from '../utils/dates.js';

const FEATURES = [
  { icon: '👀', title: 'Always watching', text: 'Official portals and notice boards are checked regularly, so you never rely on forwards.' },
  { icon: '🤖', title: 'AI reads the notice', text: 'Name, eligibility, deadline and documents are pulled out for you.' },
  { icon: '🎯', title: 'Matched to you', text: 'Set your course, state, income and marks once and see only what you are eligible for.' },
  { icon: '🔔', title: 'Timely reminders', text: 'Alerts at 7, 3 and 1 day before a deadline, in the app and by email.' },
  { icon: '📄', title: 'Document checklist', text: 'Know which documents to prepare and tick them off as you collect them.' },
  { icon: '💬', title: 'Ask the assistant', text: 'Ask questions in plain language and get answers from real, tracked scholarships.' },
];

export default function Home() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    api.get('/public/overview').then((res) => setOverview(res.data)).catch(() => {});
  }, []);

  const num = (v) => (v === undefined || v === null ? '–' : v);

  return (
    <div>
      <section className="hero">
        <h1>Never miss a scholarship deadline again</h1>
        <p>
          We watch official scholarship portals and college notice boards, and alert you only about
          scholarships that match your profile.
        </p>
        {user ? (
          <Link to="/dashboard" className="btn btn-primary">Go to dashboard</Link>
        ) : (
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary">Get started, it's free</Link>
            <Link to="/login" className="btn btn-outline">Login</Link>
          </div>
        )}
      </section>

      <section className="stats">
        <div className="card stat">
          <span className="stat-number">{num(overview?.openScholarships)}</span>
          <span className="muted small">Open scholarships tracked</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{num(overview?.closingThisWeek)}</span>
          <span className="muted small">Closing this week</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{num(overview?.officialSources)}</span>
          <span className="muted small">Official sources watched</span>
        </div>
      </section>

      {overview?.featured?.length > 0 && (
        <section className="section">
          <h2>Closing soon</h2>
          <div className="grid-3">
            {overview.featured.map((f) => {
              const left = daysLeft(f.deadline);
              return (
                <div className="card" key={f._id}>
                  <div className="card-top">
                    <h3>{f.name}</h3>
                    <span className={`badge ${left <= 7 ? 'badge-red' : 'badge-green'}`}>
                      {left === 0 ? 'Last day!' : `${left}d left`}
                    </span>
                  </div>
                  {f.provider && <p className="muted small">{f.provider}</p>}
                  <p className="small">
                    <strong>Deadline:</strong> {formatDate(f.deadline)}
                    {f.amount && <> · <strong>Amount:</strong> {f.amount}</>}
                  </p>
                </div>
              );
            })}
          </div>
          {!user && (
            <p className="center muted">
              <Link to="/register">Sign up</Link> to see which of these you are eligible for.
            </p>
          )}
        </section>
      )}

      <section className="section">
        <h2>How it works</h2>
        <div className="grid-3">
          <div className="card center"><h3>1. Create your profile</h3><p className="muted">Course, state, category, income and marks.</p></div>
          <div className="card center"><h3>2. We find matches</h3><p className="muted">New notices are read and compared to your details.</p></div>
          <div className="card center"><h3>3. Apply on time</h3><p className="muted">Get reminders and follow the official link.</p></div>
        </div>
      </section>

      <section className="section">
        <h2>Everything in one place</h2>
        <div className="grid-3">
          {FEATURES.map((f) => (
            <div className="card" key={f.title}>
              <h3>{f.icon} {f.title}</h3>
              <p className="muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {!user && (
        <section className="hero">
          <h2>Students lose money they are eligible for, just because they saw the notice too late.</h2>
          <Link to="/register" className="btn btn-primary">Create your free account</Link>
        </section>
      )}
    </div>
  );
}