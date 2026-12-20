const env = require('../config/env');
const Source = require('../models/Source');
const PageSnapshot = require('../models/PageSnapshot');
const { asyncHandler, httpError, isSafeHttpUrl } = require('../utils/helpers');
const { runCheck } = require('../jobs/checkSourcesJob');

// Official sources + this student's own links
exports.list = asyncHandler(async (req, res) => {
  const sources = await Source.find({
    $or: [{ type: 'official' }, { addedBy: req.user._id }],
  }).sort({ type: 1, name: 1 });
  res.json({ count: sources.length, sources });
});

exports.add = asyncHandler(async (req, res) => {
  const { name, url } = req.body;
  if (!name || !url) throw httpError(400, 'Name and url are required');
  if (!isSafeHttpUrl(url)) throw httpError(400, 'Please enter a valid public http(s) link');

  const exists = await Source.findOne({ url, $or: [{ type: 'official' }, { addedBy: req.user._id }] });
  if (exists) throw httpError(409, 'This link is already being tracked');

  const source = await Source.create({ name, url, type: 'custom', addedBy: req.user._id });
  res.status(201).json({ source });
});

exports.remove = asyncHandler(async (req, res) => {
  const source = await Source.findOneAndDelete({ _id: req.params.id, addedBy: req.user._id });
  if (!source) throw httpError(404, 'Source not found (you can only delete links you added)');
 await PageSnapshot.deleteMany({ source: source._id });
  res.json({ message: 'Source removed' });
});

// Admin only: protects your free Groq quota
exports.checkNow = asyncHandler(async (req, res) => {
  if (!env.adminEmails.includes(req.user.email)) {
    throw httpError(403, 'Only the admin can run a manual check');
  }
  runCheck().catch((err) => console.error('Manual check failed:', err));
  res.json({ message: 'Check started. Watch the server console for progress.' });
});