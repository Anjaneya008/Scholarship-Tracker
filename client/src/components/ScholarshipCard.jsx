import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, daysLeft } from '../utils/dates.js';
import { googleCalendarUrl, downloadIcs } from '../utils/calendar.js';

const STATUS_OPTIONS = [
  { value: 'saved', label: '⭐ Saved' },
  { value: 'applied', label: '📨 Applied' },
  { value: 'won', label: '🏆 Won' },
  { value: 'rejected', label: 'Not selected' },
];

function Chips({ label, items }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="chips">
      <span className="chips-label">{label}:</span>
      {items.map((item) => (
        <span className="chip" key={item}>{item}</span>
      ))}
    </div>
  );
}

export default function ScholarshipCard({ scholarship, onStatusChange }) {
  const s = scholarship;
  const e = s.eligibility || {};
  const check = s.check;
  const [busy, setBusy] = useState(false);

  const hasDeadline = !!s.deadline;
  const left = hasDeadline ? daysLeft(s.deadline) : null;
  const urgent = hasDeadline && left >= 0 && left <= 7;
  const safeLink = s.officialLink && /^https?:\/\//i.test(s.officialLink) ? s.officialLink : null;
  const docs = s.documents || [];
  const ready = (s.checkedDocs || []).filter((d) => docs.includes(d)).length;

  const shareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${s.name}${hasDeadline ? ` - deadline ${formatDate(s.deadline)}` : ''}. Apply: ${safeLink || ''}`
  )}`;

  const change = async (status) => {
    setBusy(true);
    try {
      await onStatusChange(s, status);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card scholarship-card">
      <div className="card-top">
        <h3>
          <Link to={`/scholarships/${s._id}`} className="card-title-link">{s.name}</Link>
        </h3>
        {hasDeadline ? (
          <span className={`badge ${left < 0 ? 'badge-gray' : urgent ? 'badge-red' : 'badge-green'}`}>
            {left < 0 ? 'Closed' : left === 0 ? 'Last day!' : `${left} day${left === 1 ? '' : 's'} left`}
          </span>
        ) : (
          <span className="badge badge-gray">Deadline not stated</span>
        )}
      </div>

      {s.provider && <p className="muted">{s.provider}</p>}
      {s.description && <p>{s.description}</p>}

      {check && (
        <div className="chips">
          {check.status === 'yes' && (
            <span className="chip chip-match">{check.passed.length ? "✓ You're eligible" : '✓ Open to everyone'}</span>
          )}
          {check.status === 'maybe' && (
            <span className="chip chip-maybe">? Add {check.missing.join(', ')} to your profile</span>
          )}
          {check.status === 'no' && <span className="chip chip-no">✗ {check.failed[0]}</span>}
          {check.status !== 'no' && check.passed.slice(0, 3).map((r) => (
            <span className="chip chip-match" key={r}>{r}</span>
          ))}
        </div>
      )}

      <div className="meta">
        <span>
          <strong>Deadline:</strong> {hasDeadline ? formatDate(s.deadline) : s.deadlineText || 'Not stated'}
        </span>
        {s.amount && <span><strong>Amount:</strong> {s.amount}</span>}
      </div>

      <Chips label="Courses" items={e.courses} />
      <Chips label="States" items={e.states} />
      <Chips label="Category" items={e.categories} />
      {docs.length > 0 && (
        <p className="muted small">📄 Documents ready: {ready}/{docs.length}</p>
      )}

      <div className="card-actions">
        {safeLink && (
          <a href={safeLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
            Apply (official link)
          </a>
        )}

        {s.guidelinesUrl && /^https?:\/\//i.test(s.guidelinesUrl) && (
          <a href={s.guidelinesUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
            Guidelines (PDF)
          </a>
        )}

        {onStatusChange &&
          (s.savedStatus ? (
            <span className="status-controls">
              <select className="status-select" value={s.savedStatus} disabled={busy} onChange={(ev) => change(ev.target.value)}>
                {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button className="link-btn" disabled={busy} onClick={() => change(null)}>Remove</button>
            </span>
          ) : (
            <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => change('saved')}>☆ Save</button>
          ))}
      </div>

      <div className="calendar-links small">
        <Link to={`/scholarships/${s._id}`}>Details</Link>
        {hasDeadline && left >= 0 && (
          <>
            {' · '}
            <a href={googleCalendarUrl(s)} target="_blank" rel="noopener noreferrer">Calendar</a>
            {' · '}
            <button className="link-btn" onClick={() => downloadIcs(s)}>.ics</button>
          </>
        )}
        {' · '}
        <a href={shareUrl} target="_blank" rel="noopener noreferrer">Share</a>
      </div>

      {s.source?.name && <p className="muted small source-line">Source: {s.source.name}</p>}
    </div>
  );
}