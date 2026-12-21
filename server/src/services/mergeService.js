const Scholarship = require('../models/Scholarship');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const Alert = require('../models/Alert');
const { httpError } = require('../utils/helpers');

const isPdf = (u) => /\.pdf(\?|$)/i.test(String(u || ''));

// Copies anything the kept record is missing from the other one
function mergeFields(keeper, other) {
  ['provider', 'description', 'amount', 'deadlineText', 'guidelinesUrl'].forEach((k) => {
    if (!keeper[k] && other[k]) keeper[k] = other[k];
  });

  // Keep the LATER deadline: an older date usually comes from last year's guideline PDF
  if (other.deadline && (!keeper.deadline || other.deadline > keeper.deadline)) {
    keeper.deadline = other.deadline;
  }

  if ((!keeper.officialLink || isPdf(keeper.officialLink)) && other.officialLink && !isPdf(other.officialLink)) {
    keeper.officialLink = other.officialLink;
  }
  keeper.documents = [...new Set([...(keeper.documents || []), ...(other.documents || [])])];

  const oe = other.eligibility || {};
  ['courses', 'years', 'states', 'categories', 'genders'].forEach((k) => {
    if (!(keeper.eligibility[k] || []).length && (oe[k] || []).length) keeper.eligibility[k] = oe[k];
  });
  ['maxIncome', 'minMarks', 'other'].forEach((k) => {
    if (!keeper.eligibility[k] && oe[k]) keeper.eligibility[k] = oe[k];
  });
  ['disabilityOnly', 'minorityOnly'].forEach((k) => {
    keeper.eligibility[k] = keeper.eligibility[k] === true || oe[k] === true;
  });
}

// Merges `otherId` INTO `keeperId`, moves students' saved applications over, then deletes `other`
async function mergeScholarships(keeperId, otherId) {
  if (String(keeperId) === String(otherId)) throw httpError(400, 'Choose a different scholarship to merge into');

  const [keeper, other] = await Promise.all([Scholarship.findById(keeperId), Scholarship.findById(otherId)]);
  if (!keeper || !other) throw httpError(404, 'Scholarship not found');

  mergeFields(keeper, other);
  keeper.locked = true;
  await keeper.save();

  for (const a of await Application.find({ scholarship: other._id })) {
    try {
      a.scholarship = keeper._id;
      await a.save();
    } catch (err) {
      if (err.code === 11000) await a.deleteOne(); // the student already saved the kept one
      else throw err;
    }
  }

  await Notification.updateMany({ scholarship: other._id }, { scholarship: keeper._id });
  await Alert.deleteMany({ scholarship: other._id });
  await Scholarship.deleteOne({ _id: other._id });
  return keeper;
}

module.exports = { mergeScholarships };