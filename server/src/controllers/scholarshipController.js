const mongoose = require('mongoose');
const Scholarship = require('../models/Scholarship');
const Source = require('../models/Source');
const Application = require('../models/Application');
const { checkEligibility, isActive } = require('../services/matcherService');
const { asyncHandler, httpError } = require('../utils/helpers');

const lower = (arr) => (arr || []).map((x) => String(x).toLowerCase());
const overlap = (a, b) => lower(a).filter((x) => lower(b).includes(x)).length;

async function visibleSourceIds(user) {
  const sources = await Source.find({
    $or: [{ type: 'official' }, { addedBy: user._id }],
  }).select('_id');
  return sources.map((s) => s._id);
}

// Adds: check (eligibility result), matched, matchReasons, savedStatus, checkedDocs
function decorate(doc, profile, app) {
  const o = doc.toObject ? doc.toObject() : doc;
  const check = checkEligibility(o, profile);
  o.check = check;
  o.matched = check.status !== 'no';
  o.matchReasons = check.passed;
  o.savedStatus = app ? app.status : null;
  o.checkedDocs = app ? app.checkedDocs : [];
  return o;
}

// Students only ever see scholarships an admin has approved
// ?matched=true -> only matching ones, ?includeExpired=true -> also closed ones
exports.list = asyncHandler(async (req, res) => {
  const ids = await visibleSourceIds(req.user);

  const [items, apps] = await Promise.all([
    Scholarship.find({ source: { $in: ids }, reviewStatus: 'approved' }).populate('source', 'name url'),
    Application.find({ user: req.user._id }),
  ]);

  const appMap = new Map(apps.map((a) => [String(a.scholarship), a]));
  const showExpired = req.query.includeExpired === 'true';

  let list = items
    .filter((s) => showExpired || isActive(s))
    .map((s) => decorate(s, req.user.profile, appMap.get(String(s._id))));

  if (req.query.matched === 'true') list = list.filter((s) => s.matched);

  list.sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0;
    if (!a.deadline) return 1;
    if (!b.deadline) return -1;
    return a.deadline - b.deadline;
  });

  res.json({ count: list.length, scholarships: list });
});

exports.getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid scholarship id');

  const ids = await visibleSourceIds(req.user);
  const item = await Scholarship.findOne({ _id: id, source: { $in: ids }, reviewStatus: 'approved' }).populate(
    'source',
    'name url'
  );
  if (!item) throw httpError(404, 'Scholarship not found');

  const [app, others] = await Promise.all([
    Application.findOne({ user: req.user._id, scholarship: item._id }),
    Scholarship.find({ source: { $in: ids }, reviewStatus: 'approved', _id: { $ne: item._id } }),
  ]);

  const e = item.eligibility || {};
  const similar = others
    .filter(isActive)
    .map((o) => {
      const oe = o.eligibility || {};
      const score =
        (o.provider && o.provider === item.provider ? 2 : 0) +
        overlap(e.courses, oe.courses) +
        overlap(e.categories, oe.categories) +
        overlap(e.states, oe.states);
      return { o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ o }) => ({ _id: o._id, name: o.name, provider: o.provider, amount: o.amount, deadline: o.deadline }));

  res.json({ scholarship: decorate(item, req.user.profile, app), similar });
});