const norm = (v) => String(v || '').trim().toLowerCase();
const present = (v) => norm(v) !== '';

function listMatches(list, value) {
  const items = (list || []).map(norm).filter(Boolean);
  if (items.length === 0) return true;
  const v = norm(value);
  if (!v) return true;
  return items.some((x) => x === 'all' || x === 'any' || x === v || x.includes(v) || v.includes(x));
}

// "2nd year" and "2" should match
function yearMatches(list, value) {
  const items = (list || []).map(norm).filter(Boolean);
  if (items.length === 0) return true;
  const v = norm(value);
  if (!v) return true;
  const digit = (s) => (String(s).match(/\d/) || [])[0];
  const vd = digit(v);
  return items.some((x) => {
    if (x === 'all' || x === 'any') return true;
    const xd = digit(x);
    return vd && xd ? vd === xd : x.includes(v) || v.includes(x);
  });
}

const gender = (s) => {
  const t = norm(s);
  if (/female|women|woman|girl/.test(t)) return 'female';
  if (/male|men|boy/.test(t)) return 'male';
  return t;
};

function genderMatches(list, value) {
  const items = (list || []).map(gender).filter(Boolean);
  if (items.length === 0) return true;
  return items.includes('all') || items.includes('any') || items.includes(gender(value));
}

function isActive(scholarship) {
  if (!scholarship.deadline) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return scholarship.deadline >= today;
}

// status: 'yes' (all known rules pass) | 'maybe' (nothing fails, but the profile lacks info) | 'no'
function checkEligibility(scholarship, profile) {
  const e = scholarship.eligibility || {};
  const p = profile || {};
  const passed = [];
  const failed = [];
  const missing = [];

  const listRule = (label, list, value, fn) => {
    const items = (list || []).filter(Boolean);
    if (items.length === 0) return;
    if (!present(value)) return missing.push(label);
    if (fn(list, value)) passed.push(`${label}: ${value}`);
    else failed.push(`${label} must be ${items.join(' / ')}`);
  };

  listRule('Course', e.courses, p.course, listMatches);
  listRule('Year', e.years, p.year, yearMatches);
  listRule('State', e.states, p.state, listMatches);
  listRule('Category', e.categories, p.category, listMatches);
  listRule('Gender', e.genders, p.gender, genderMatches);

  const maxIncome = Number(e.maxIncome) || 0;
  if (maxIncome > 0) {
    const income = parseFloat(p.income);
    if (Number.isNaN(income)) missing.push('Family income');
    else if (income <= maxIncome) passed.push('Income within limit');
    else failed.push(`Family income is above ₹${maxIncome.toLocaleString('en-IN')}`);
  }

  const minMarks = Number(e.minMarks) || 0;
  if (minMarks > 0) {
    const marks = parseFloat(p.marks);
    if (Number.isNaN(marks)) missing.push('Marks');
    else if (marks >= minMarks) passed.push(`Marks above ${minMarks}%`);
    else failed.push(`Marks below ${minMarks}%`);
  }

  if (e.disabilityOnly) {
    if (!present(p.disability)) missing.push('Disability status');
    else if (norm(p.disability) === 'yes') passed.push('Disability category');
    else failed.push('Only for students with a disability');
  }

  if (e.minorityOnly) {
    if (!present(p.minority)) missing.push('Minority status');
    else if (norm(p.minority) === 'yes') passed.push('Minority category');
    else failed.push('Only for minority students');
  }

  const status = failed.length ? 'no' : missing.length ? 'maybe' : 'yes';
  return { status, passed, failed, missing };
}

const matchesProfile = (scholarship, profile) => checkEligibility(scholarship, profile).status !== 'no';
const matchReasons = (scholarship, profile) => checkEligibility(scholarship, profile).passed;

module.exports = { checkEligibility, matchesProfile, matchReasons, isActive };