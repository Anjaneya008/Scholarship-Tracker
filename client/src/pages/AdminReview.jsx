import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { formatDate } from '../utils/dates.js';

const FLAG_LABEL = {
  no_deadline: 'No deadline',
  closed: 'Closed',
  no_eligibility: 'No eligibility found',
  no_amount: 'No amount',
  possible_duplicate: 'Possible duplicate',
};
const REVIEW_FLAGS = ['no_deadline', 'no_eligibility', 'possible_duplicate'];
const STATUS_LABEL = { pending: 'Pending', approved: 'Approved', hidden: 'Hidden' };
const STATUS_BADGE = { pending: 'badge-red', approved: 'badge-green', hidden: 'badge-gray' };

const FILTERS = [
  ['review', 'Needs review'],
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['hidden', 'Hidden'],
  ['all', 'All'],
];

const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
const toLines = (a) => (a || []).join('\n');
const needsReview = (i) => i.reviewStatus !== 'hidden' && i.flags.some((f) => REVIEW_FLAGS.includes(f));

function eligibilitySummary(e = {}) {
  const parts = [];
  if ((e.courses || []).length) parts.push(`Courses: ${e.courses.join(', ')}`);
  if ((e.years || []).length) parts.push(`Years: ${e.years.join(', ')}`);
  if ((e.states || []).length) parts.push(`States: ${e.states.join(', ')}`);
  if ((e.categories || []).length) parts.push(`Categories: ${e.categories.join(', ')}`);
  if ((e.genders || []).length) parts.push(`Gender: ${e.genders.join(', ')}`);
  if (e.maxIncome) parts.push(`Income up to ₹${Number(e.maxIncome).toLocaleString('en-IN')}`);
  if (e.minMarks) parts.push(`Marks at least ${e.minMarks}%`);
  if (e.disabilityOnly) parts.push('Disability only');
  if (e.minorityOnly) parts.push('Minority only');
  if (e.other) parts.push(e.other);
  return parts.length ? parts.join(' · ') : 'No eligibility rules found (students see it as open to everyone)';
}

function EditForm({ item, onSave, onCancel }) {
  const e = item.eligibility || {};
  const [f, setF] = useState({
    name: item.name || '',
    provider: item.provider || '',
    description: item.description || '',
    amount: item.amount || '',
    deadline: item.deadline ? String(item.deadline).slice(0, 10) : '',
    deadlineText: item.deadlineText || '',
    officialLink: item.officialLink || '',
    guidelinesUrl: item.guidelinesUrl || '',
    documents: toLines(item.documents),
    courses: toLines(e.courses),
    years: toLines(e.years),
    states: toLines(e.states),
    categories: toLines(e.categories),
    genders: toLines(e.genders),
    maxIncome: e.maxIncome || '',
    minMarks: e.minMarks || '',
    disabilityOnly: !!e.disabilityOnly,
    minorityOnly: !!e.minorityOnly,
    other: e.other || '',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k) => (ev) => setF({ ...f, [k]: ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value });

  const submit = async () => {
    setSaving(true);
    setErr('');
    try {
      await onSave({
        name: f.name,
        provider: f.provider,
        description: f.description,
        amount: f.amount,
        deadline: f.deadline || null,
        deadlineText: f.deadlineText,
        officialLink: f.officialLink,
        guidelinesUrl: f.guidelinesUrl,
        documents: lines(f.documents),
        eligibility: {
          courses: lines(f.courses),
          years: lines(f.years),
          states: lines(f.states),
          categories: lines(f.categories),
          genders: lines(f.genders),
          maxIncome: f.maxIncome === '' ? null : Number(f.maxIncome),
          minMarks: f.minMarks === '' ? null : Number(f.minMarks),
          disabilityOnly: f.disabilityOnly,
          minorityOnly: f.minorityOnly,
          other: f.other,
        },
      });
    } catch (error) {
      setErr(getErrorMessage(error));
      setSaving(false);
    }
  };

  const field = (label, key, extra = {}, wide = false) => (
    <label className={wide ? 'wide' : ''}>
      {label}
      <input value={f[key]} onChange={set(key)} {...extra} />
    </label>
  );
  const area = (label, key, rows = 3, hint = '') => (
    <label>
      {label} {hint && <span className="muted small">({hint})</span>}
      <textarea rows={rows} value={f[key]} onChange={set(key)} />
    </label>
  );

  return (
    <div className="merge-box">
      <div className="edit-grid">
        {field('Name', 'name', {}, true)}
        {field('Provider', 'provider')}
        {field('Amount', 'amount')}
        {field('Deadline', 'deadline', { type: 'date' })}
        {field('Deadline as written', 'deadlineText')}
        {field('Apply link', 'officialLink', { type: 'url' })}
        {field('Guidelines (PDF) link', 'guidelinesUrl', { type: 'url' })}
        <label className="wide">
          Description
          <textarea rows={2} value={f.description} onChange={set('description')} />
        </label>
        {area('Courses', 'courses', 3, 'one per line')}
        {area('Years', 'years', 3, 'one per line, e.g. 2')}
        {area('States', 'states', 3, 'one per line')}
        {area('Categories', 'categories', 3, 'SC, ST, OBC... one per line')}
        {area('Gender', 'genders', 2, 'Female / Male, or empty')}
        {area('Documents needed', 'documents', 3, 'one per line')}
        {field('Max family income (₹)', 'maxIncome', { type: 'number', min: 0 })}
        {field('Minimum marks (%)', 'minMarks', { type: 'number', min: 0, max: 100 })}
        <label className="inline-check">
          <input type="checkbox" checked={f.disabilityOnly} onChange={set('disabilityOnly')} /> Disability students only
        </label>
        <label className="inline-check">
          <input type="checkbox" checked={f.minorityOnly} onChange={set('minorityOnly')} /> Minority students only
        </label>
        <label className="wide">
          Other conditions
          <textarea rows={2} value={f.other} onChange={set('other')} />
        </label>
      </div>
      {err && <p className="alert alert-error">{err}</p>}
      <div className="admin-actions">
        <button className="btn btn-primary btn-sm" disabled={saving} onClick={submit}>
          {saving ? 'Saving...' : 'Save and lock'}
        </button>
        <button className="btn btn-outline btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function MergeBox({ item, all, onMerge, onCancel }) {
  const suggested = item.similarTo || [];
  const others = all.filter((x) => x._id !== item._id);
  const [target, setTarget] = useState(suggested[0]?._id || '');
  const [busy, setBusy] = useState(false);

  return (
    <div className="merge-box">
      <p className="small">
        Merge <strong>this</strong> scholarship into the one you keep. Missing details are copied over, the later
        deadline wins, and students' saved applications move to the kept one.
      </p>
      <select className="status-select" value={target} onChange={(ev) => setTarget(ev.target.value)}>
        <option value="">Choose the scholarship to keep...</option>
        {suggested.length > 0 && (
          <optgroup label="Suggested (similar names)">
            {suggested.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </optgroup>
        )}
        <optgroup label="All others">
          {others.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
        </optgroup>
      </select>
      <div className="admin-actions">
        <button
          className="btn btn-primary btn-sm"
          disabled={!target || busy}
          onClick={async () => {
            setBusy(true);
            await onMerge(target);
            setBusy(false);
          }}
        >
          Merge
        </button>
        <button className="btn btn-outline btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function AdminReviewInner() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('review');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [editId, setEditId] = useState(null);
  const [mergeId, setMergeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    try {
      const [l, s] = await Promise.all([api.get('/admin/scholarships'), api.get('/admin/stats')]);
      setItems(l.data.scholarships);
      setStats(s.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (fn, okMessage) => {
    setError('');
    setMessage('');
    try {
      await fn();
      if (okMessage) setMessage(okMessage);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const setStatus = (item, status) =>
    run(() => api.post(`/admin/scholarships/${item._id}/status`, { status }));

  const bulk = (status) => {
    const count = selected.size;
    return run(async () => {
      await api.post('/admin/scholarships/bulk-status', { ids: [...selected], status });
      setSelected(new Set());
    }, `Updated ${count} scholarship(s)`);
  };

  const remove = (item) => {
    if (!window.confirm(`Delete "${item.name}"? It may come back on the next crawl. Use Hide to keep it away from students.`)) return;
    run(() => api.delete(`/admin/scholarships/${item._id}`), 'Deleted');
  };

  const tabCount = (key) => {
    if (key === 'review') return items.filter(needsReview).length;
    if (key === 'all') return items.length;
    return items.filter((i) => i.reviewStatus === key).length;
  };

  const visible = useMemo(() => {
    let list = items;
    if (filter === 'review') list = list.filter(needsReview);
    else if (filter !== 'all') list = list.filter((i) => i.reviewStatus === filter);
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((i) => [i.name, i.provider].join(' ').toLowerCase().includes(q));
    return list;
  }, [items, filter, search]);

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allSelected = visible.length > 0 && visible.every((i) => selected.has(i._id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visible.map((i) => i._id)));

  const badSources = (stats?.sources || []).filter((s) => s.lastError);

  return (
    <div>
      <h2>Review scholarships</h2>
      <p className="muted">
        Students only see <strong>Approved</strong> scholarships. Anything you edit is locked, so the crawler never
        overwrites it.
      </p>

      {stats && (
        <div className="stats">
          <div className="card stat"><span className="stat-number">{stats.users}</span><span className="muted small">Students</span></div>
          <div className="card stat"><span className="stat-number">{stats.applications}</span><span className="muted small">Saved applications</span></div>
          <div className="card stat"><span className="stat-number">{badSources.length}</span><span className="muted small">Sources with errors</span></div>
        </div>
      )}

      {stats?.topSaved?.length > 0 && (
        <p className="muted small">Most saved: {stats.topSaved.map((t) => `${t.name} (${t.saves})`).join(' · ')}</p>
      )}
      {badSources.map((s) => (
        <p key={s.url} className="alert alert-error small">{s.name}: {s.lastError}</p>
      ))}

      {message && <p className="alert alert-success">{message}</p>}
      {error && <p className="alert alert-error">{error}</p>}

      <div className="tabs wrap">
        {FILTERS.map(([key, label]) => (
          <button key={key} className={`tab ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>
            {label} <span className="muted">({tabCount(key)})</span>
          </button>
        ))}
      </div>

      <div className="admin-toolbar">
        <input className="filter-search" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <label className="inline-check">
          <input type="checkbox" checked={allSelected} onChange={toggleAll} /> Select all shown
        </label>
        {selected.size > 0 && (
          <>
            <span className="muted small">{selected.size} selected</span>
            <button className="btn btn-primary btn-sm" onClick={() => bulk('approved')}>Approve</button>
            <button className="btn btn-outline btn-sm" onClick={() => bulk('hidden')}>Hide</button>
          </>
        )}
      </div>

      {loading && <p className="muted">Loading...</p>}
      {!loading && visible.length === 0 && <p className="card center muted">Nothing here.</p>}

      {visible.map((i) => (
        <div className="card admin-row" key={i._id}>
          <div className="admin-head">
            <input type="checkbox" checked={selected.has(i._id)} onChange={() => toggle(i._id)} />
            <strong className="admin-name">{i.name}</strong>
            <span className={`badge ${STATUS_BADGE[i.reviewStatus]}`}>{STATUS_LABEL[i.reviewStatus]}</span>
            {i.locked && (
              <span className="badge badge-gray" title="Edited by an admin, the crawler will not overwrite it">Locked</span>
            )}
          </div>

          <p className="muted small">
            {i.provider || 'No provider'} · Source: {i.source?.name} · Deadline: {i.deadline ? formatDate(i.deadline) : 'none'}
            {i.amount ? ` · ${i.amount}` : ''}
          </p>
          <p className="small">{eligibilitySummary(i.eligibility)}</p>

          {i.flags.length > 0 && (
            <div className="chips">
              {i.flags.map((fl) => (
                <span key={fl} className={`chip ${['closed', 'no_amount'].includes(fl) ? '' : 'chip-warn'}`}>
                  {FLAG_LABEL[fl]}
                </span>
              ))}
            </div>
          )}
          {i.similarTo.length > 0 && (
            <p className="muted small">Similar to: {i.similarTo.map((s) => s.name).join(' | ')}</p>
          )}

          <p className="small">
            {i.officialLink && <a href={i.officialLink} target="_blank" rel="noopener noreferrer">Apply link</a>}
            {i.guidelinesUrl && <> · <a href={i.guidelinesUrl} target="_blank" rel="noopener noreferrer">Guidelines PDF</a></>}
          </p>

          <div className="admin-actions">
            {i.reviewStatus !== 'approved' && (
              <button className="btn btn-primary btn-sm" onClick={() => setStatus(i, 'approved')}>Approve</button>
            )}
            {i.reviewStatus !== 'hidden' && (
              <button className="btn btn-outline btn-sm" onClick={() => setStatus(i, 'hidden')}>Hide</button>
            )}
            <button className="btn btn-outline btn-sm" onClick={() => { setEditId(editId === i._id ? null : i._id); setMergeId(null); }}>Edit</button>
            <button className="btn btn-outline btn-sm" onClick={() => { setMergeId(mergeId === i._id ? null : i._id); setEditId(null); }}>Merge into...</button>
            <button className="btn btn-danger btn-sm" onClick={() => remove(i)}>Delete</button>
          </div>

          {editId === i._id && (
            <EditForm
              item={i}
              onCancel={() => setEditId(null)}
              onSave={async (payload) => {
                await api.put(`/admin/scholarships/${i._id}`, payload);
                setEditId(null);
                setMessage('Saved. This scholarship is now locked from crawler changes.');
                await load();
              }}
            />
          )}
          {mergeId === i._id && (
            <MergeBox
              item={i}
              all={items}
              onCancel={() => setMergeId(null)}
              onMerge={async (intoId) => {
                await run(() => api.post(`/admin/scholarships/${i._id}/merge`, { intoId }), 'Merged');
                setMergeId(null);
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function AdminReview() {
  const { user } = useAuth();
  if (!user?.isAdmin) return <p className="alert alert-error">This page is for admins only.</p>;
  return <AdminReviewInner />;
}