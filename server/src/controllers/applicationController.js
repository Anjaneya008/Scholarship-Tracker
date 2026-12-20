const mongoose = require('mongoose');
const Application = require('../models/Application');
const Scholarship = require('../models/Scholarship');
const { asyncHandler, httpError } = require('../utils/helpers');

const STATUSES = ['saved', 'applied', 'won', 'rejected'];

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid scholarship id');
};

exports.list = asyncHandler(async (req, res) => {
  const apps = await Application.find({ user: req.user._id })
    .populate({ path: 'scholarship', populate: { path: 'source', select: 'name url' } })
    .sort({ updatedAt: -1 });

  const scholarships = apps
    .filter((a) => a.scholarship)
    .map((a) => ({ ...a.scholarship.toObject(), savedStatus: a.status, checkedDocs: a.checkedDocs }));

  res.json({ count: scholarships.length, scholarships });
});

exports.upsert = asyncHandler(async (req, res) => {
  const { scholarshipId } = req.params;
  const status = req.body.status || 'saved';

  checkId(scholarshipId);
  if (!STATUSES.includes(status)) throw httpError(400, 'Invalid status');
  if (!(await Scholarship.exists({ _id: scholarshipId }))) throw httpError(404, 'Scholarship not found');

  const app = await Application.findOneAndUpdate(
    { user: req.user._id, scholarship: scholarshipId },
    { status },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  );

  res.json({ application: app });
});

// Tick documents the student already has. Also saves the scholarship if it wasn't saved.
exports.updateChecklist = asyncHandler(async (req, res) => {
  const { scholarshipId } = req.params;
  checkId(scholarshipId);

  const s = await Scholarship.findById(scholarshipId).select('documents');
  if (!s) throw httpError(404, 'Scholarship not found');

  const requested = Array.isArray(req.body.checkedDocs) ? req.body.checkedDocs.map(String) : [];
  const checkedDocs = requested.filter((d) => s.documents.includes(d));

  const app = await Application.findOneAndUpdate(
    { user: req.user._id, scholarship: scholarshipId },
    { $set: { checkedDocs }, $setOnInsert: { status: 'saved' } },
    { upsert: true, returnDocument: 'after' }
  );

  res.json({ application: app });
});

exports.remove = asyncHandler(async (req, res) => {
  const { scholarshipId } = req.params;
  checkId(scholarshipId);
  await Application.deleteOne({ user: req.user._id, scholarship: scholarshipId });
  res.json({ message: 'Removed' });
});