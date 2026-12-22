// The common documents students are asked for. `synonyms` are used later to match the
// document names the AI extracts from scholarship pages.
const CATALOG = [
  { key: 'aadhaar', name: 'Aadhaar card', mayExpire: false, synonyms: ['aadhaar', 'aadhar', 'uidai'] },
  { key: 'income', name: 'Income certificate', mayExpire: true, synonyms: ['income certificate', 'income proof', 'family income', 'income'] },
  { key: 'caste', name: 'Caste certificate', mayExpire: false, synonyms: ['caste', 'category certificate', 'scheduled caste', 'scheduled tribe', 'tribe certificate', 'obc certificate'] },
  { key: 'domicile', name: 'Domicile certificate', mayExpire: true, synonyms: ['domicile', 'residence certificate', 'resident certificate', 'residential', 'nativity', 'local certificate'] },
  { key: 'marksheet', name: 'Last marksheet', mayExpire: false, synonyms: ['marksheet', 'mark sheet', 'marks card', 'grade card', 'transcript', 'previous year marks', 'last exam marks', 'marks statement', 'academic record'] },
  { key: 'bonafide', name: 'Bonafide certificate', mayExpire: true, synonyms: ['bonafide', 'bona fide', 'enrolment', 'enrollment', 'study certificate'] },
  { key: 'bank', name: 'Bank passbook', mayExpire: false, synonyms: ['bank', 'passbook', 'cancelled cheque', 'ifsc'] },
  { key: 'disability', name: 'Disability certificate', mayExpire: false, synonyms: ['disability', 'pwd', 'divyang', 'udid', 'handicap'] },
  { key: 'photo', name: 'Passport-size photo', mayExpire: false, synonyms: ['photograph', 'passport size', 'passport-size', 'photo'] },
  { key: 'college_id', name: 'College ID card', mayExpire: false, synonyms: ['college id', 'student id', 'identity card', 'id card'] },
  { key: 'fee_receipt', name: 'Fee receipt', mayExpire: false, synonyms: ['fee receipt', 'fee payment', 'fees paid', 'tuition receipt'] },
  { key: 'age_proof', name: 'Age proof / birth certificate', mayExpire: false, synonyms: ['birth certificate', 'age proof', 'date of birth'] },
];

const findCatalog = (key) => CATALOG.find((c) => c.key === key) || null;

// "Income proof from employer" -> 'income'. Returns null when nothing matches.
function matchCatalogKey(text) {
  const t = String(text || '').toLowerCase();
  const hit = CATALOG.find((c) => c.synonyms.some((s) => t.includes(s)));
  return hit ? hit.key : null;
}

module.exports = { CATALOG, findCatalog, matchCatalogKey };