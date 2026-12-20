const Alert = require('../models/Alert');
const Notification = require('../models/Notification');
const { sendScholarshipEmail } = require('./notifierService');

const fmt = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

function dedupeKeyFor(s, kind, extra) {
  const dl = s.deadline ? s.deadline.toISOString() : 'none';
  return kind === 'reminder' ? `${s._id}:reminder:${extra.daysLeft}:${dl}` : `${s._id}:${kind}:${dl}`;
}

function contentFor(s, kind, extra) {
  const deadline = s.deadline ? fmt(s.deadline) : s.deadlineText || 'not stated';
  if (kind === 'new') return { title: `New: ${s.name}`, message: `Deadline: ${deadline}` };
  if (kind === 'deadline_changed') return { title: `Deadline changed: ${s.name}`, message: `New deadline: ${deadline}` };
  const d = extra.daysLeft;
  return { title: `${d === 1 ? '1 day' : `${d} days`} left: ${s.name}`, message: `Deadline: ${deadline}` };
}

// Creates the in-app notification (always) and sends an email (only if the student wants emails).
// Returns false if this exact alert was already sent before.
async function notifyUser(user, scholarship, kind, extra = {}) {
  try {
    await Alert.create({
      user: user._id,
      scholarship: scholarship._id,
      kind,
      dedupeKey: dedupeKeyFor(scholarship, kind, extra),
      channel: 'app',
    });
  } catch (err) {
    if (err.code === 11000) return false; // already notified
    throw err;
  }

  const { title, message } = contentFor(scholarship, kind, extra);
  await Notification.create({ user: user._id, scholarship: scholarship._id, kind, title, message });

  if (user.emailAlerts) {
    try {
      await sendScholarshipEmail(user, scholarship, kind, extra);
    } catch (err) {
      console.error(`Email to ${user.email} failed:`, err.message);
    }
  }
  return true;
}

module.exports = { notifyUser };