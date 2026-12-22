const { httpError } = require('../utils/helpers');

const DAY_MS = 86400000;

// status: ready | expiring (within 30 days) | expired
function describeDocument(doc) {
  const out = {
    key: doc.key,
    name: doc.name,
    custom: doc.key.startsWith('custom_'),
    expiresOn: doc.expiresOn,
    status: 'ready',
    daysLeft: null,
  };

  if (doc.expiresOn) {
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const days = Math.round((doc.expiresOn.getTime() - todayUtc) / DAY_MS);
    out.daysLeft = days;
    out.status = days < 0 ? 'expired' : days <= 30 ? 'expiring' : 'ready';
  }
  return out;
}

// undefined = leave unchanged, null = clear, Date = set
function parseExpiry(value) {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  throw httpError(400, 'Expiry date must look like 2027-06-30');
}

module.exports = { describeDocument, parseExpiry };