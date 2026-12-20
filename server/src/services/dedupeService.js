// Decides whether two scholarship names describe the same scheme
const DROP = new Set([
  'scheme', 'schemes', 'scholarship', 'scholarships', 'merit', 'based', 'welfare', 'special',
  'central', 'sector', 'for', 'the', 'of', 'and', 'in', 'to', 'students', 'student', 'technical',
  'pm', 'prime', 'minister', 'ministers', 's', 'a', 'under', 'wards', 'fellowship',
]);

// Words that must be identical for two names to count as the same scheme
const MARKERS = new Set(['degree', 'diploma', 'renewal', 'ug', 'pg', 'school', 'schools', 'college', 'post', 'pre', 'matric']);

function tokens(name) {
  const t = String(name).replace(/\bNER\b/i, 'north eastern region').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  return new Set(t.split(' ').filter((x) => x && !DROP.has(x)));
}

const markersOf = (set) => [...set].filter((t) => MARKERS.has(t)).sort().join(',');

function similar(a, b) {
  if (markersOf(a) !== markersOf(b)) return false;
  const inter = [...a].filter((t) => b.has(t)).length;
  const union = new Set([...a, ...b]).size;
  const minSize = Math.min(a.size, b.size);
  if (!minSize) return false;
  return inter / union >= 0.75 || (minSize >= 3 && inter / minSize >= 0.9);
}

module.exports = { tokens, similar };