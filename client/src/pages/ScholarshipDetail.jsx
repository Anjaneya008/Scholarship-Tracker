import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { formatDate, daysLeft } from '../utils/dates.js';
import { googleCalendarUrl, downloadIcs } from '../utils/calendar.js';

const STATUS_OPTIONS = [
  { value: 'saved', label: '⭐ Saved' },
  { value: 'applied', label: '📨 Applied' },
  { value: 'won', label: '🏆 Won' },
  { value: 'rejected', label: 'Not selected' },
];

const list = (a) => (a && a.length ? a.join(', ') : null);

export default function ScholarshipDetail() {
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    api
      .get(`/scholarships/${id}`)
      .then((res) => {
        setS(res.data.scholarship);
        setSimilar(res.data.similar);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  if (loading) return <p className="muted">Loading...</p>;
  if (error) return <p className="alert alert-error">{error} <Link to="/dashboard">Back to dashboard</Link></p>;
  if (!s) return null;

  const e = s.eligibility || {};
  const hasDeadline = !!s.deadline;
  const left = hasDeadline ? daysLeft(s.deadline) : null;
  const safeLink = s.officialLink && /^https?:\/\//i.test(s.officialLink) ? s.officialLink : null;
  const docs = s.documents || [];
  const done = (s.checkedDocs || []).filter((d) => docs.includes(d));
  const pct = docs.length ? Math.round((done.length / docs.length) * 100) : 0;
  const check = s.check;

  const rows = [
    ['Courses', list(e.courses)],
    ['Years', list(e.years)],
    ['States', list(e.states)],
    ['Categories', list(e.categories)],
    ['Gender', list(e.genders)],
    ['Family income', Number(e.maxIncome) > 0 ? `Up to ₹${Number(e.maxIncome).toLocaleString('en-IN')} per year` : null],
    ['Minimum marks', Number(e.minMarks) > 0 ? `${e.minMarks}%` : null],
    ['Special', [e.disabilityOnly && 'Students with disability', e.minorityOnly && 'Minority students'].filter(Boolean).join(', ') || null],
    ['Other conditions', e.other || null],
  ].filter(([, v]) => v);

  const setStatus = async (status) => {
    try {
      if (status) await api.put(`/applications/${s._id}`, { status });
      else await api.delete(`/applications/${s._id}`);
      setS((prev) => ({ ...prev, savedStatus: status, checkedDocs: status ? prev.checkedDocs : [] }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const toggleDoc = async (doc) => {
    const current = s.checkedDocs || [];
    const next = current.includes(doc) ? current.filter((d) => d !== doc) : [...current, doc];
    setS((prev) => ({ ...prev, checkedDocs: next, savedStatus: prev.savedStatus || 'saved' }));
    try {
      await api.put(`/applications/${s._id}/checklist`, { checkedDocs: next });
    } catch (err) {
      setError(getErrorMessage(err));
      load();
    }
  };

  const askAi = () => {
    window.dispatchEvent(
      new CustomEvent('ask-assistant', {
        detail: `Explain "${s.name}" in simple words, tell me if I am eligible and which documents I need.`,
      })
    );
  };

  const shareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${s.name}${hasDeadline ? ` - deadline ${formatDate(s.deadline)}` : ''}. Apply: ${safeLink || ''}`
  )}`;

  return (
    <div>
      <p><Link to="/dashboard">← Back</Link></p>

      <div className="card">
        <div className="card-top">
          <h2>{s.name}</h2>
          {hasDeadline ? (
            <span className={`badge ${left < 0 ? 'badge-gray' : left <= 7 ? 'badge-red' : 'badge-green'}`}>
              {left < 0 ? 'Closed' : left === 0 ? 'Last day!' : `${left} day${left === 1 ? '' : 's'} left`}
            </span>
          ) : (
            <span className="badge badge-gray">Deadline not stated</span>
          )}
        </div>

        {s.provider && <p className="muted">{s.provider}</p>}
        {s.description && <p>{s.description}</p>}

        <div className="meta">
          <span><strong>Deadline:</strong> {hasDeadline ? formatDate(s.deadline) : s.deadlineText || 'Not stated'}</span>
          {s.amount && <span><strong>Amount:</strong> {s.amount}</span>}
        </div>

        {check && check.status === 'yes' && (
          <p className="alert alert-success">
            ✓ {check.passed.length ? `You look eligible: ${check.passed.join(' · ')}` : 'This scholarship is open to everyone.'}
          </p>
        )}
        {check && check.status === 'maybe' && (
          <p className="alert alert-info">
            ? You may be eligible, but we need more details. Add <strong>{check.missing.join(', ')}</strong> to your{' '}
            <Link to="/profile">profile</Link>.
          </p>
        )}
        {check && check.status === 'no' && (
          <p className="alert alert-error">✗ You may not be eligible: {check.failed.join('; ')}.</p>
        )}

        <div className="action-row">
          {safeLink && (
            <a href={safeLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Apply (official link)
            </a>
          )}
          {s.guidelinesUrl && /^https?:\/\//i.test(s.guidelinesUrl) && (
            <a href={s.guidelinesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              Guidelines (PDF)
            </a>
          )}
          {s.savedStatus ? (
            <span className="status-controls">
              <select className="status-select" value={s.savedStatus} onChange={(ev) => setStatus(ev.target.value)}>
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button className="link-btn" onClick={() => setStatus(null)}>Remove</button>
            </span>
          ) : (
            <button className="btn btn-outline" onClick={() => setStatus('saved')}>☆ Save</button>
          )}
          <button className="btn btn-outline" onClick={askAi}>🤖 Ask AI about this</button>
          <a className="btn btn-outline" href={shareUrl} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
        </div>

        {hasDeadline && left >= 0 && (
          <p className="small muted">
            📅 <a href={googleCalendarUrl(s)} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
            {' · '}
            <button className="link-btn" onClick={() => downloadIcs(s)}>Download .ics</button>
          </p>
        )}
      </div>

      <div className="grid-2 align-start">
        <div className="card">
          <h3>Who can apply</h3>
          {rows.length === 0 ? (
            <p className="muted">No specific restrictions were found on the page.</p>
          ) : (
            <dl className="detail-grid">
              {rows.map(([label, value]) => (
                <div key={label} className="detail-row">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="card">
          <h3>Document checklist</h3>
          {docs.length === 0 ? (
            <p className="muted">No documents were listed. Check the official page for requirements.</p>
          ) : (
            <>
              <p className="small muted">{done.length} of {docs.length} ready</p>
              <div className="progress"><div className="progress-bar" style={{ width: `${pct}%` }} /></div>
              {docs.map((d) => (
                <label key={d} className={`doc-item ${done.includes(d) ? 'done' : ''}`}>
                  <input type="checkbox" checked={done.includes(d)} onChange={() => toggleDoc(d)} />
                  <span>{d}</span>
                </label>
              ))}
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h3>How to apply (general steps)</h3>
        <ol className="steps">
          <li>Read the eligibility above and check it against your details.</li>
          <li>Get your documents ready using the checklist.</li>
          <li>Open the official link and create or log in to your account.</li>
          <li>Fill in the form and upload your documents.</li>
          <li>Submit before the deadline and save the acknowledgement.</li>
        </ol>
        <p className="muted small">
          Source: {s.source?.name || 'tracked page'}. Always verify the details on the official page before applying.
        </p>
      </div>

      {similar.length > 0 && (
        <div className="card">
          <h3>Similar scholarships</h3>
          {similar.map((x) => (
            <p key={x._id}>
              <Link to={`/scholarships/${x._id}`}>{x.name}</Link>
              {x.deadline && <span className="muted small"> · deadline {formatDate(x.deadline)}</span>}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}