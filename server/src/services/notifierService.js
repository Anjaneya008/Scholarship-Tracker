const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;
let emailBlockedUntil = 0; // set when Gmail rejects the login, so we stop retrying for a while

function getTransporter() {
  if (!env.emailUser || !env.emailPass) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: env.emailUser, pass: env.emailPass },
    });
  }
  return transporter;
}

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    : 'Not stated';

function buildSubject(s, kind, extra) {
  if (kind === 'new') return `New scholarship: ${s.name}`;
  if (kind === 'deadline_changed') return `Deadline updated: ${s.name}`;
  const d = extra.daysLeft;
  return `${d === 1 ? 'Only 1 day left' : `${d} days left`}: ${s.name}`;
}

function buildIntro(kind, extra) {
  if (kind === 'new') return 'A new scholarship matching your profile was found:';
  if (kind === 'deadline_changed') return 'The deadline changed for a scholarship matching your profile:';
  return `Reminder: ${extra.daysLeft} day(s) left to apply for this scholarship:`;
}

// Returns true if the email was actually sent
async function sendScholarshipEmail(user, scholarship, kind, extra = {}) {
  const subject = buildSubject(scholarship, kind, extra);

  const deadline = scholarship.deadline
    ? formatDate(scholarship.deadline)
    : scholarship.deadlineText || 'Not stated';

  const docs = scholarship.documents && scholarship.documents.length
    ? `Documents needed: ${scholarship.documents.join(', ')}`
    : null;

  const text = [
    `Hi ${user.name},`,
    '',
    buildIntro(kind, extra),
    '',
    `Name: ${scholarship.name}`,
    scholarship.provider ? `Provider: ${scholarship.provider}` : null,
    scholarship.amount ? `Amount: ${scholarship.amount}` : null,
    `Deadline: ${deadline}`,
    docs,
    `Apply here (official link): ${scholarship.officialLink}`,
    '',
    'Please verify the details on the official page before applying.',
  ]
    .filter((line) => line !== null)
    .join('\n');

  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[ALERT - email not configured] to ${user.email}\n${subject}\n${text}\n`);
    return false;
  }

  if (Date.now() < emailBlockedUntil) return false;

  try {
    await mailer.sendMail({
      from: `Scholarship Tracker <${env.emailUser}>`,
      to: user.email,
      subject,
      text,
    });
    return true;
  } catch (err) {
    if (err.code === 'EAUTH') {
      emailBlockedUntil = Date.now() + 60 * 60 * 1000;
      console.error('Gmail rejected the login. Emails paused for 1 hour. Check EMAIL_USER and EMAIL_PASS in .env.');
      return false;
    }
    throw err;
  }
}

module.exports = { sendScholarshipEmail };