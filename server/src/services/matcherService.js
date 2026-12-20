const norm = (v) => String(v || '').trim().toLowerCase();
const present = (v) => norm(v) !== '';
const keep = (list, test) => (list || []).filter((x) => norm(x) && test(norm(x)));

// ---------- which list items are actually usable for matching ----------

// "Merit" / "Welfare" describe the scheme type, not a student category
const relevantCategories = (list) => keep(list, (x) => !/merit|welfare|need|based|means/.test(x));

// Only real years of study ("2", "2nd year"), not things like "After Class XII"
const relevantYears = (list) =>
  keep(
    list,
    (x) =>
      /^[1-5]$/.test(x) ||
      /\b(1st|2nd|3rd|4th|5th|first|second|third|fourth|fifth)\b/.test(x) ||
      (/\byear\b/.test(x) && /\d/.test(x))
  );

const normState = (s) => norm(s).replace(/&/g, 'and').replace(/\s*\((ut|nct)\)/g, '');

// ---------- matchers ----------

function listMatches(list, value) {
  const items = (list || []).map(norm).filter(Boolean);
  if (items.length === 0) return true;
  const v = norm(value);
  if (!v) return true;
  return items.some((x) => x === 'all' || x === 'any' || x === v || x.includes(v) || v.includes(x));
}

function stateMatches(list, value) {
  const items = (list || []).map(normState).filter(Boolean);
  if (items.length === 0) return true;
  const v = normState(value);
  if (!v) return true;

  // "All except Rajasthan, Kerala" (sometimes split into several items)
  const exceptItem = items.find((x) => /^(all\b.*\bexcept|except|other than|excluding)\b/.test(x));
  if (exceptItem) {
    const first = exceptItem.replace(/^.*?\b(except|other than|excluding)\b/, '');
    const excluded = [first, ...items.filter((x) => x !== exceptItem)]
      .join(',')
      .split(/,|\/|\band\b/)
      .map((s) => s.trim())
      .filter(Boolean);
    return !excluded.some((x) => x === v || x.includes(v) || v.includes(x));
  }

  return items.some((x) => x === 'all' || x === 'any' || x.includes('all india') || x === v || x.includes(v) || v.includes(x));
}

// "Degree" and "Diploma" are levels, not subjects
function courseMatches(list, value) {
  const items = (list || []).map(norm).filter(Boolean);
  if (items.length === 0) return true;
  const v = norm(value);
  if (!v) return true;
  const isDiploma = v.includes('diploma');

  return items.some((x) => {
    if (x === 'all' || x === 'any' || x.includes('all courses')) return true;
    if (x === v || x.includes(v) || v.includes(x)) return true;
    if (x.includes('diploma')) return isDiploma;
    if (x.includes('technical')) return /engineer|pharmac|architect|manage|tech/.test(v) && !isDiploma;
    if (/degree|undergraduate|\bug\b|general|professional|graduate/.test(x)) return !isDiploma;
    return false;
  });
}

function yearMatches(list, value) {
  const items = (list || []).map(norm).filter(Boolean);
  if (items.length === 0) return true;
  const v = norm(value);
  if (!v) return true;
  const digit = (s) => (String(s).match(/\d/) || [])[0];
  const vd = digit(v);
  return items.some((x) => {
    const xd = digit(x);
    if (vd && xd) return vd === xd;
    if (/first/.test(x)) return vd === '1';
    if (/second/.test(x)) return vd === '2';
    if (/third/.test(x)) return vd === '3';
    if (/fourth/.test(x)) return vd === '4';
    if (/fifth/.test(x)) return vd === '5';
    return false;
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
    if (!list || list.length === 0) return;
    if (!present(value)) return missing.push(label);
    if (fn(list, value)) passed.push(`${label}: ${value}`);
    else failed.push(`${label} must be ${list.slice(0, 4).join(' / ')}${list.length > 4 ? ' ...' : ''}`);
  };

  listRule('Course', (e.courses || []).filter(Boolean), p.course, courseMatches);
  listRule('Year', relevantYears(e.years), p.year, yearMatches);
  listRule('State', (e.states || []).filter(Boolean), p.state, stateMatches);
  listRule('Category', relevantCategories(e.categories), p.category, listMatches);
  listRule('Gender', (e.genders || []).filter(Boolean), p.gender, genderMatches);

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