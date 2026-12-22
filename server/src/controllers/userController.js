const { asyncHandler, httpError, publicUser } = require('../utils/helpers');

const TEXT_FIELDS = ['course', 'year', 'state', 'category', 'gender'];
const NUMBER_FIELDS = ['income', 'marks'];
const YES_NO_FIELDS = ['disability', 'minority'];
const REQUIRED_FOR_ONBOARDING = ['course', 'year', 'state', 'category', 'gender'];

exports.getMe = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

exports.updateMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const { name, profile, emailAlerts, completeOnboarding } = req.body;

  if (name) user.name = String(name).trim();
  if (typeof emailAlerts === 'boolean') user.emailAlerts = emailAlerts;

  if (profile) {
    TEXT_FIELDS.forEach((f) => {
      if (profile[f] !== undefined) user.profile[f] = String(profile[f]).trim();
    });
    NUMBER_FIELDS.forEach((f) => {
      if (profile[f] !== undefined) {
        const cleaned = String(profile[f]).replace(/,/g, '').trim();
        user.profile[f] = cleaned === '' || Number.isNaN(Number(cleaned)) ? '' : cleaned;
      }
    });
    YES_NO_FIELDS.forEach((f) => {
      if (profile[f] !== undefined) {
        const v = String(profile[f]).toLowerCase();
        user.profile[f] = ['yes', 'no'].includes(v) ? v : '';
      }
    });
  }

  // Finishing the sign-up questions: the server checks the answers, not just the screen
  if (completeOnboarding === true) {
    const missing = REQUIRED_FOR_ONBOARDING.filter((k) => !String(user.profile[k] || '').trim());
    if (missing.length) throw httpError(400, `Please answer: ${missing.join(', ')}`);
    user.onboarded = true;
  }

  await user.save();
  res.json({ user: publicUser(user) });
});