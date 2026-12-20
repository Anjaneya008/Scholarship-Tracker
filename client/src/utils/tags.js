// Turns a scholarship's eligibility rules into browsable tags
export const CATEGORY_TAGS = [
  'Girls / Women', 'SC / ST', 'OBC', 'Minority', 'Disability',
  'Merit-based', 'Income-based', 'All India', 'State-specific', 'Open to all',
];

export function getTags(s) {
  const e = s.eligibility || {};
  const cats = (e.categories || []).map((c) => String(c).toLowerCase());
  const tags = [];

  if ((e.genders || []).some((g) => /female|women|woman|girl/i.test(g))) tags.push('Girls / Women');
  if (cats.some((c) => /\bsc\b|\bst\b|scheduled/.test(c))) tags.push('SC / ST');
  if (cats.some((c) => /obc/.test(c))) tags.push('OBC');
  if (e.minorityOnly || cats.some((c) => /minorit/.test(c))) tags.push('Minority');
  if (e.disabilityOnly || cats.some((c) => /disab|pwd|divyang/.test(c))) tags.push('Disability');
  if (Number(e.minMarks) > 0) tags.push('Merit-based');
  if (Number(e.maxIncome) > 0) tags.push('Income-based');
  tags.push((e.states || []).length ? 'State-specific' : 'All India');

  const unrestricted =
    !(e.courses || []).length && !(e.years || []).length && !(e.states || []).length &&
    !(e.categories || []).length && !(e.genders || []).length &&
    !(Number(e.maxIncome) > 0) && !(Number(e.minMarks) > 0) && !e.disabilityOnly && !e.minorityOnly;
  if (unrestricted) tags.push('Open to all');

  (e.courses || []).forEach((c) => tags.push(c));
  return tags;
}