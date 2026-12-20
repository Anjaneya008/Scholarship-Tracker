import { useState } from 'react';

const STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh',
  'Lakshadweep', 'Puducherry',
];

const COURSES = ['Engineering', 'Medical', 'Science', 'Commerce', 'Arts', 'Law', 'Management', 'Pharmacy', 'Diploma'];
const YEARS = ['1', '2', '3', '4', '5'];
const CATEGORIES = ['General', 'OBC', 'SC', 'ST', 'EWS', 'Minority', 'Other'];
const GENDERS = ['Female', 'Male', 'Other'];

export default function ProfileForm({ initialProfile = {}, initialEmailAlerts = true, onSubmit, submitLabel = 'Save' }) {
  const [form, setForm] = useState({
    course: initialProfile.course || '',
    year: initialProfile.year || '',
    state: initialProfile.state || '',
    category: initialProfile.category || '',
    gender: initialProfile.gender || '',
    income: initialProfile.income || '',
    marks: initialProfile.marks || '',
    disability: initialProfile.disability || '',
    minority: initialProfile.minority || '',
  });
  const [emailAlerts, setEmailAlerts] = useState(initialEmailAlerts);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({ profile: form, emailAlerts });
    } finally {
      setSaving(false);
    }
  };

  const select = (name, label, options, placeholder) => (
    <label>
      {label}
      <select name={name} value={form[name]} onChange={handleChange}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <form onSubmit={handleSubmit} className="form">
      <label>
        Course
        <input name="course" list="course-options" value={form.course} onChange={handleChange} placeholder="e.g. Engineering" />
        <datalist id="course-options">
          {COURSES.map((c) => <option key={c} value={c} />)}
        </datalist>
      </label>

      {select('year', 'Year', YEARS, 'Select year')}
      {select('state', 'State', STATES, 'Select state')}
      {select('category', 'Category', CATEGORIES, 'Select category')}
      {select('gender', 'Gender', GENDERS, 'Select gender')}

      <label>
        Annual family income (₹)
        <input name="income" type="number" min="0" value={form.income} onChange={handleChange} placeholder="e.g. 250000" />
      </label>

      <label>
        Marks in last exam (%)
        <input name="marks" type="number" min="0" max="100" step="0.1" value={form.marks} onChange={handleChange} placeholder="e.g. 78" />
      </label>

      <label>
        Do you have a disability?
        <select name="disability" value={form.disability} onChange={handleChange}>
          <option value="">Prefer not to say</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>

      <label>
        Do you belong to a minority community?
        <select name="minority" value={form.minority} onChange={handleChange}>
          <option value="">Prefer not to say</option>
          <option value="yes">Yes</option>
          <option value="no">No</option>
        </select>
      </label>

      <label className="checkbox">
        <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} />
        Also send me email alerts for matching scholarships
      </label>

      <button className="btn btn-primary" disabled={saving}>
        {saving ? 'Saving...' : submitLabel}
      </button>
    </form>
  );
}