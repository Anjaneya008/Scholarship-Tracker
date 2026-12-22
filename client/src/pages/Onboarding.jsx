import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';
import { STATES, COURSES, YEARS, CATEGORIES, GENDERS } from '../utils/options.js';

const STEPS = 4;
const SKIP = 'skip'; // "prefer not to say" while answering; saved as an empty value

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
  const [skipIncome, setSkipIncome] = useState(false);
  const [skipMarks, setSkipMarks] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }));
  const isNum = (v) => v !== '' && Number.isFinite(Number(v));

  // Every step needs an answer. "Prefer not to say" counts as an answer.
  const valid = {
    1: !!f.course.trim() && !!f.year,
    2: !!f.state && !!f.category && !!f.gender,
    3:
      (skipIncome || (isNum(f.income) && Number(f.income) >= 0)) &&
      (skipMarks || (isNum(f.marks) && Number(f.marks) >= 0 && Number(f.marks) <= 100)),
    4: !!f.disability && !!f.minority,
  }[step];

  const cleaned = () => ({
    ...f,
    income: skipIncome ? '' : f.income,
    marks: skipMarks ? '' : f.marks,
    disability: f.disability === SKIP ? '' : f.disability,
    minority: f.minority === SKIP ? '' : f.minority,
  });

  const next = () => {
    setError('');
    api.put('/users/me', { profile: cleaned() }).catch(() => {}); // keep progress if the page is refreshed
    setStep(step + 1);
  };

  const finish = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/users/me', { profile: cleaned(), completeOnboarding: true });
      if (!res.data.user.onboarded) {
        throw new Error('The server did not confirm your answers. Restart the API server (it may be running old code) and try again.');
      }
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
                {result.maybe} more could fit. Add the details you skipped on your profile and we'll tell you for sure.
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
      {step === 1 && (
        <p className="alert alert-info">
          Welcome, {user.name.split(' ')[0]}! Answer a few quick questions so we only show scholarships you can
          actually apply for. It takes about a minute.
        </p>
      )}
      <p className="muted small">Step {step} of {STEPS}</p>
      <div className="wizard-progress"><div className="wizard-bar" style={{ width: `${pct}%` }} /></div>

      {step === 1 && (
        <>
          <h2>What are you studying?</h2>
          <p className="muted small">Course</p>
          <div className="choices">
            {COURSES.map((c) => (
              <Choice key={c} active={f.course === c} onClick={() => set('course', c)}>{c}</Choice>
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
              <Choice key={y} active={f.year === y} onClick={() => set('year', y)}>Year {y}</Choice>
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
              <Choice key={c} active={f.category === c} onClick={() => set('category', c)}>{c}</Choice>
            ))}
          </div>
          <p className="muted small">Gender</p>
          <div className="choices">
            {GENDERS.map((g) => (
              <Choice key={g} active={f.gender === g} onClick={() => set('gender', g)}>{g}</Choice>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2>Money and marks</h2>
          <p className="muted small">
            Many scholarships have an income limit or a minimum percentage. If you'd rather not share one, tick
            "I prefer not to say".
          </p>
          <label className="wizard-field">
            Annual family income (₹)
            <input
              type="number"
              min="0"
              placeholder="e.g. 250000"
              value={skipIncome ? '' : f.income}
              disabled={skipIncome}
              onChange={(e) => set('income', e.target.value)}
            />
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={skipIncome} onChange={(e) => setSkipIncome(e.target.checked)} />
            I prefer not to say
          </label>

          <label className="wizard-field">
            Marks in your last exam (%)
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              placeholder="e.g. 78"
              value={skipMarks ? '' : f.marks}
              disabled={skipMarks}
              onChange={(e) => set('marks', e.target.value)}
            />
          </label>
          <label className="inline-check">
            <input type="checkbox" checked={skipMarks} onChange={(e) => setSkipMarks(e.target.checked)} />
            I prefer not to say
          </label>
        </>
      )}

      {step === 4 && (
        <>
          <h2>A few more details</h2>
          <p className="muted small">
            Some scholarships are only for certain groups. We use this only to match you. "Prefer not to say" is fine.
          </p>
          <p className="muted small">Do you have a disability?</p>
          <div className="choices">
            <Choice active={f.disability === 'yes'} onClick={() => set('disability', 'yes')}>Yes</Choice>
            <Choice active={f.disability === 'no'} onClick={() => set('disability', 'no')}>No</Choice>
            <Choice active={f.disability === SKIP} onClick={() => set('disability', SKIP)}>Prefer not to say</Choice>
          </div>
          <p className="muted small">Do you belong to a minority community?</p>
          <div className="choices">
            <Choice active={f.minority === 'yes'} onClick={() => set('minority', 'yes')}>Yes</Choice>
            <Choice active={f.minority === 'no'} onClick={() => set('minority', 'no')}>No</Choice>
            <Choice active={f.minority === SKIP} onClick={() => set('minority', SKIP)}>Prefer not to say</Choice>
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
          {!valid && <span className="muted small">Answer every question to continue</span>}
          {step < STEPS ? (
            <button className="btn btn-primary" onClick={next} disabled={!valid}>Next</button>
          ) : (
            <button className="btn btn-primary" onClick={finish} disabled={!valid || saving}>
              {saving ? 'Finding your matches...' : 'Finish'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}