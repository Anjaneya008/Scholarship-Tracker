const Scholarship = require('../models/Scholarship');
const Source = require('../models/Source');
const { isActive } = require('../services/matcherService');
const { asyncHandler } = require('../utils/helpers');

// Shown on the home page to visitors who are not logged in
exports.overview = asyncHandler(async (req, res) => {
  const sources = await Source.find({ type: 'official' }).select('_id');
  const all = await Scholarship.find({
    source: { $in: sources.map((s) => s._id) },
    reviewStatus: 'approved',
  });
  const open = all.filter(isActive);

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const withDeadline = open.filter((s) => s.deadline).sort((a, b) => a.deadline - b.deadline);
  const closingThisWeek = withDeadline.filter((s) => (s.deadline.getTime() - todayUtc) / 86400000 <= 7).length;

  res.json({
    openScholarships: open.length,
    closingThisWeek,
    officialSources: sources.length,
    featured: withDeadline.slice(0, 6).map((s) => ({
      _id: s._id,
      name: s.name,
      provider: s.provider,
      amount: s.amount,
      deadline: s.deadline,
      officialLink: s.officialLink,
    })),
  });
});