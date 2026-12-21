import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { STATES, COURSES, YEARS, CATEGORIES, GENDERS } from '../utils/options.js';

const STEPS = 4;

function Choice({ active, onClick, children }) {
  return (
    <button type="button" className={`choice ${active ? 'active' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

export default function Onboarding() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const p = user.profile || {};

  const [step, setStep] = useState(1);
  const [f, setF] = useState({
    course: p.course || '',
    year: p.year || '',
    state: p.state || '',
    category: p.category || '',
    gender: p.gender || '',
    income: p.income || '',
    marks: p.marks || '',
    disability: p.disability || '',
    minority: p.minority || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }));
  const pick = (key, value) => set(key, f[key] === value ? '' : value); // click again to unselect

  const finish = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/users/me', { profile: f });
      setUser(res.data.user);

      const list = await api.get('/scholarships');
      const items = list.data.scholarships;
      setResult({
        total: items.length,
        yes: items.filter((i) => i.check?.status === 'yes').length,
        maybe: items.filter((i) => i.check?.status === 'maybe').length,
      });
      setStep(STEPS + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ---------- results screen ----------
  if (step > STEPS) {
    return (
      <div className="wizard card center">
        <h2>You're all set, {user.name.split(' ')[0]} 🎉</h2>
        {result.total === 0 ? (
          <p className="muted">No scholarships are published yet. We'll alert you as soon as some match your profile.</p>
        ) : (
          <>
            <p className="big-number">{result.yes}</p>
            <p>scholarship{result.yes === 1 ? '' : 's'} you are eligible for</p>
            {result.maybe > 0 && (
              <p className="muted">
                {result.maybe} more could fit. Add the details you skipped (income, marks and so on) and we'll tell you for sure.
              </p>
            )}
          </>
        )}
        <div className="action-row" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>See my scholarships</button>
          <Link to="/profile" className="btn btn-outline">Edit my profile</Link>
        </div>
      </div>
    );
  }

  // ---------- steps ----------
  const pct = Math.round(((step - 1) / STEPS) * 100);

  return (
    <div className="wizard card">
      <p className="muted small">Step {step} of {STEPS}</p>
      <div className="wizard-progress"><div className="wizard-bar" style={{ width: `${pct}%` }} /></div>

      {step === 1 && (
        <>
          <h2>What are you studying?</h2>
          <p className="muted small">Course</p>
          <div className="choices">
            {COURSES.map((c) => (
              <Choice key={c} active={f.course === c} onClick={() => pick('course', c)}>{c}</Choice>
            ))}
          </div>
          <label className="wizard-field">
            Other course
            <input
              placeholder="Type it here if it's not listed"
              value={COURSES.includes(f.course) ? '' : f.course}
              onChange={(e) => set('course', e.target.value)}
            />
          </label>
          <p className="muted small">Year of study</p>
          <div className="choices">
            {YEARS.map((y) => (
              <Choice key={y} active={f.year === y} onClick={() => pick('year', y)}>Year {y}</Choice>
            ))}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h2>Where are you from?</h2>
          <label className="wizard-field">
            State
            <select value={f.state} onChange={(e) => set('state', e.target.value)}>
              <option value="">Select your state</option>
              {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <p className="muted small">Category</p>
          <div className="choices">
            {CATEGORIES.map((c) => (
              <Choice key={c} active={f.category === c} onClick={() => pick('category', c)}>{c}</Choice>
            ))}
          </div>
          <p className="muted small">Gender</p>
          <div className="choices">
            {GENDERS.map((g) => (
              <Choice key={g} active={f.gender === g} onClick={() => pick('gender', g)}>{g}</Choice>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2>Money and marks</h2>
          <p className="muted small">Optional. Many scholarships have an income limit or a minimum percentage.</p>
          <label className="wizard-field">
            Annual family income (₹)
            <input type="number" min="0" placeholder="e.g. 250000" value={f.income} onChange={(e) => set('income', e.target.value)} />
          </label>
          <label className="wizard-field">
            Marks in your last exam (%)
            <input type="number" min="0" max="100" step="0.1" placeholder="e.g. 78" value={f.marks} onChange={(e) => set('marks', e.target.value)} />
          </label>
        </>
      )}

      {step === 4 && (
        <>
          <h2>A few more details</h2>
          <p className="muted small">
            Optional. Some scholarships are only for certain groups. We use this only to match you, and you can leave
            any of it blank.
          </p>
          <p className="muted small">Do you have a disability?</p>
          <div className="choices">
            <Choice active={f.disability === 'yes'} onClick={() => pick('disability', 'yes')}>Yes</Choice>
            <Choice active={f.disability === 'no'} onClick={() => pick('disability', 'no')}>No</Choice>
          </div>
          <p className="muted small">Do you belong to a minority community?</p>
          <div className="choices">
            <Choice active={f.minority === 'yes'} onClick={() => pick('minority', 'yes')}>Yes</Choice>
            <Choice active={f.minority === 'no'} onClick={() => pick('minority', 'no')}>No</Choice>
          </div>
        </>
      )}

      {error && <p className="alert alert-error">{error}</p>}

      <div className="wizard-nav">
        <div>
          {step > 1 && (
            <button className="btn btn-outline btn-sm" onClick={() => setStep(step - 1)} disabled={saving}>Back</button>
          )}
        </div>
        <div className="wizard-right">
          {step >= 3 && step < STEPS && (
            <button className="link-btn" onClick={() => setStep(step + 1)}>Skip</button>
          )}
          {step < STEPS ? (
            <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Next</button>
          ) : (
            <button className="btn btn-primary" onClick={finish} disabled={saving}>
              {saving ? 'Finding your matches...' : 'Finish'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}