const User = require('../models/User');
const { matchesProfile, isActive } = require('./matcherService');
const { notifyUser } = require('./notificationService');

// In-app notification for every matching student, plus an email if they want emails.
// Official sources -> all students. A student's own link -> only that student.
async function notifyMatches(source, scholarship, kind) {
  if (!isActive(scholarship)) return;

  const query = {};
  if (source && source.addedBy) query._id = source.addedBy;
  const users = await User.find(query);

  for (const user of users) {
    if (!matchesProfile(scholarship, user.profile)) continue;
    try {
      await notifyUser(user, scholarship, kind);
    } catch (err) {
      console.error(`Failed to notify ${user.email}:`, err.message);
    }
  }
}

module.exports = { notifyMatches };