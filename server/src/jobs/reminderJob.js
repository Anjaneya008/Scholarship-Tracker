const cron = require('node-cron');
const env = require('../config/env');
const Scholarship = require('../models/Scholarship');
const User = require('../models/User');
const Application = require('../models/Application');
const { matchesProfile } = require('../services/matcherService');
const { notifyUser } = require('../services/notificationService');

const REMINDER_DAYS = [7, 3, 1];
const DAY_MS = 86400000;

async function runReminders() {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const scholarships = await Scholarship.find({
    deadline: { $gte: new Date(todayUtc) },
    reviewStatus: 'approved',
  }).populate('source');
  const users = await User.find();
  let count = 0;

  for (const s of scholarships) {
    const days = Math.round((s.deadline.getTime() - todayUtc) / DAY_MS);
    if (!REMINDER_DAYS.includes(days) || !s.source) continue;

    const apps = await Application.find({ scholarship: s._id });
    const appByUser = new Map(apps.map((a) => [String(a.user), a]));

    for (const user of users) {
      // A student's own link is only relevant to that student
      if (s.source.addedBy && String(s.source.addedBy) !== String(user._id)) continue;

      const app = appByUser.get(String(user._id));
      if (app && app.status !== 'saved') continue;             // already applied / finished
      if (!app && !matchesProfile(s, user.profile)) continue;  // not saved and doesn't match

      try {
        if (await notifyUser(user, s, 'reminder', { daysLeft: days })) count += 1;
      } catch (err) {
        console.error(`Reminder failed for ${user.email}:`, err.message);
      }
    }
  }

  console.log(`Reminder run finished, ${count} reminder(s) created`);
}

function startReminderScheduler() {
  if (!cron.validate(env.reminderCron)) {
    console.error(`Invalid REMINDER_CRON: ${env.reminderCron}`);
    return;
  }
  cron.schedule(
    env.reminderCron,
    () => {
      runReminders().catch((err) => console.error('Reminder run failed:', err));
    },
    { timezone: env.timezone }
  );
  console.log(`Reminder scheduler started (${env.reminderCron})`);
}

module.exports = { startReminderScheduler, runReminders };

// `npm run reminders` runs it once right now (handy for testing)
if (require.main === module) {
  const mongoose = require('mongoose');
  const connectDB = require('../config/db');
  connectDB()
    .then(runReminders)
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}