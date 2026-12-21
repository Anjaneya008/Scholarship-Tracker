const mongoose = require('mongoose');
const Scholarship = require('../models/Scholarship');
const Source = require('../models/Source');
const User = require('../models/User');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const Alert = require('../models/Alert');
const { tokens, similar } = require('../services/dedupeService');
const { mergeScholarships } = require('../services/mergeService');
const { notifyMatches } = require('../services/matchNotifier');
const { isActive } = require('../services/matcherService');
const { asyncHandler, httpError, normalizeKey, isSafeHttpUrl } = require('../utils/helpers');

const STATUSES = ['pending', 'approved', 'hidden'];

const text = (v) => String(v == null ? '' : v).trim();
const arr = (v) => (Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : null);

const hasEligibility = (e = {}) =>
  ['courses', 'years', 'states', 'categories', 'genders'].some((k) => (e[k] || []).length) ||
  e.maxIncome || e.minMarks || e.disabilityOnly || e.minorityOnly || e.other;

function flagsFor(s) {
  const flags = [];
  if (!s.deadline) flags.push('no_deadline');
  else if (!isActive(s)) flags.push('closed');
  if (!hasEligibility(s.eligibility)) flags.push('no_eligibility');
  if (!s.amount) flags.push('no_amount');
  return flags;
}

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid scholarship id');
};

async function applyStatus(s, status, adminId) {
  const wasApproved = s.reviewStatus === 'approved';
  s.reviewStatus = status;
  s.reviewedAt = new Date();
  s.reviewedBy = adminId;
  await s.save();

  // Students are told about a scholarship when it becomes visible, not when it is crawled
  if (status === 'approved' && !wasApproved && isActive(s)) {
    notifyMatches(s.source, s, 'new').catch((err) => console.error('Notify failed:', err.message));
  }
}

// Every scholarship from official sources, with review flags and similar-name suggestions
exports.list = asyncHandler(async (req, res) => {
  const all = (await Scholarship.find().populate('source', 'name type').sort({ updatedAt: -1 })).filter(
    (s) => s.source && s.source.type === 'official'
  );
  const sets = all.map((s) => tokens(s.name));

  const scholarships = all.map((s, i) => {
    const o = s.toObject();
    o.flags = flagsFor(o);
    o.similarTo = [];
    for (let j = 0; j < all.length; j += 1) {
      if (j !== i && similar(sets[i], sets[j])) o.similarTo.push({ _id: all[j]._id, name: all[j].name });
    }
    o.similarTo = o.similarTo.slice(0, 6);
    if (o.similarTo.length) o.flags.push('possible_duplicate');
    return o;
  });

  res.json({ count: scholarships.length, scholarships });
});

exports.stats = asyncHandler(async (req, res) => {
  const [users, applications, sources, top] = await Promise.all([
    User.countDocuments(),
    Application.countDocuments(),
    Source.find({ type: 'official' }).select('name url lastCheckedAt lastError lastSummary'),
    Application.aggregate([
      { $group: { _id: '$scholarship', saves: { $sum: 1 } } },
      { $sort: { saves: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'scholarships', localField: '_id', foreignField: '_id', as: 's' } },
      { $unwind: '$s' },
      { $project: { _id: 1, saves: 1, name: '$s.name' } },
    ]),
  ]);

  res.json({ users, applications, sources, topSaved: top });
});

exports.update = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const s = await Scholarship.findById(req.params.id);
  if (!s) throw httpError(404, 'Scholarship not found');
  const b = req.body || {};

  if (b.name !== undefined) {
    const name = text(b.name);
    if (!name) throw httpError(400, 'Name cannot be empty');
    s.name = name;
    s.key = normalizeKey(name);
  }

  ['provider', 'description', 'amount', 'deadlineText'].forEach((k) => {
    if (b[k] !== undefined) s[k] = text(b[k]);
  });

  ['officialLink', 'guidelinesUrl'].forEach((k) => {
    if (b[k] === undefined) return;
    const v = text(b[k]);
    if (v && !isSafeHttpUrl(v)) throw httpError(400, `${k} must be a valid http(s) link`);
    s[k] = v;
  });

  if (b.deadline !== undefined) {
    if (!b.deadline) s.deadline = null;
    else if (/^\d{4}-\d{2}-\d{2}$/.test(b.deadline)) s.deadline = new Date(`${b.deadline}T00:00:00Z`);
    else throw httpError(400, 'Deadline must look like 2026-12-31');
  }

  const docs = arr(b.documents);
  if (docs) s.documents = docs;

  const e = b.eligibility;
  if (e && typeof e === 'object') {
    ['courses', 'years', 'states', 'categories', 'genders'].forEach((k) => {
      const a = arr(e[k]);
      if (a) s.eligibility[k] = a;
    });
    ['maxIncome', 'minMarks'].forEach((k) => {
      if (e[k] === undefined) return;
      const n = Number(e[k]);
      s.eligibility[k] = e[k] === null || e[k] === '' || !Number.isFinite(n) || n <= 0 ? null : n;
    });
    ['disabilityOnly', 'minorityOnly'].forEach((k) => {
      if (typeof e[k] === 'boolean') s.eligibility[k] = e[k];
    });
    if (e.other !== undefined) s.eligibility.other = text(e.other);
  }

  s.locked = true; // the crawler must never overwrite a hand-checked record
  await s.save();
  res.json({ scholarship: s });
});

exports.setStatus = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status');

  const s = await Scholarship.findById(req.params.id).populate('source');
  if (!s) throw httpError(404, 'Scholarship not found');

  await applyStatus(s, status, req.user._id);
  res.json({ scholarship: s });
});

exports.bulkStatus = asyncHandler(async (req, res) => {
  const { ids, status } = req.body;
  if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status');
  if (!Array.isArray(ids) || ids.length === 0) throw httpError(400, 'Select at least one scholarship');
  if (ids.length > 200) throw httpError(400, 'Too many at once (max 200)');
  ids.forEach(checkId);

  const list = await Scholarship.find({ _id: { $in: ids } }).populate('source');
  for (const s of list) await applyStatus(s, status, req.user._id);
  res.json({ updated: list.length });
});

exports.merge = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  checkId(req.body.intoId);
  const keeper = await mergeScholarships(req.body.intoId, req.params.id);
  res.json({ scholarship: keeper });
});

exports.remove = asyncHandler(async (req, res) => {
  checkId(req.params.id);
  const s = await Scholarship.findByIdAndDelete(req.params.id);
  if (!s) throw httpError(404, 'Scholarship not found');
  await Promise.all([
    Application.deleteMany({ scholarship: s._id }),
    Notification.deleteMany({ scholarship: s._id }),
    Alert.deleteMany({ scholarship: s._id }),
  ]);
  res.json({ message: 'Deleted' });
});