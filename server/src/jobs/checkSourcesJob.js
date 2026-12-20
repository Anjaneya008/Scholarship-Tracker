const cron = require('node-cron');
const env = require('../config/env');
const Source = require('../models/Source');
const Scholarship = require('../models/Scholarship');
const User = require('../models/User');
const { fetchPageText } = require('../services/scraperService');
const { detectChange, saveSnapshot } = require('../services/changeDetector');
const { extractScholarships } = require('../services/aiExtractor');
const { matchesProfile, isActive } = require('../services/matcherService');
const { notifyUser } = require('../services/notificationService');
const { normalizeKey, sleep } = require('../utils/helpers');

let isRunning = false;

const toArray = (v) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);
const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

function parseDeadline(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return isNaN(d.getTime()) ? null : d;
}

// In-app notification for every matching student, plus an email if they want emails.
// Official sources -> all students. A student's own link -> only that student.
async function notifyMatches(source, scholarship, kind) {
  if (!isActive(scholarship)) return;

  const query = {};
  if (source.addedBy) query._id = source.addedBy;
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

async function processScholarships(source, items) {
  for (const item of items) {
    if (!item || !item.name) continue;

    const key = normalizeKey(item.name);
    const deadline = parseDeadline(item.deadline);
    const e = item.eligibility || {};

    const data = {
      source: source._id,
      key,
      name: String(item.name).trim(),
      provider: item.provider || '',
      description: item.description || '',
      amount: item.amount || '',
      eligibility: {
        courses: toArray(e.courses),
        years: toArray(e.years),
        states: toArray(e.states),
        categories: toArray(e.categories),
        genders: toArray(e.genders),
        maxIncome: toNumber(e.maxIncome),
        minMarks: toNumber(e.minMarks),
        disabilityOnly: e.disabilityOnly === true,
        minorityOnly: e.minorityOnly === true,
        other: e.other || '',
      },
      documents: toArray(item.documents),
      deadline,
      deadlineText: item.deadlineText || '',
      officialLink: item.officialLink || source.url,
    };

    const existing = await Scholarship.findOne({ source: source._id, key });

    if (!existing) {
      const created = await Scholarship.create(data);
      await notifyMatches(source, created, 'new');
    } else {
      const oldTime = existing.deadline ? existing.deadline.getTime() : null;
      const newTime = deadline ? deadline.getTime() : null;
      Object.assign(existing, data);
      await existing.save();
      if (newTime && oldTime !== newTime) {
        await notifyMatches(source, existing, 'deadline_changed');
      }
    }
  }
}

async function checkSource(source) {
  try {
    const text = await fetchPageText(source.url);
    if (text.length < 200) {
      throw new Error('Page returned almost no text (it may need JavaScript to load)');
    }

    const { changed, hash } = await detectChange(source, text);

    if (changed) {
      console.log(`Change detected: ${source.name}`);
      const items = await extractScholarships(text, source.url);
      await processScholarships(source, items);
      await saveSnapshot(source, text, hash);
    } else {
      console.log(`No change: ${source.name}`);
    }

    source.lastCheckedAt = new Date();
    source.lastError = '';
    await source.save();
  } catch (err) {
    console.error(`Error checking ${source.name}:`, err.message);
    source.lastCheckedAt = new Date();
    source.lastError = err.message;
    await source.save();
  }
}

async function runCheck() {
  if (isRunning) {
    console.log('A check is already running, skipping');
    return;
  }
  isRunning = true;
  try {
    const sources = await Source.find({ active: true });
    console.log(`Checking ${sources.length} sources...`);
    for (const source of sources) {
      await checkSource(source);
      await sleep(2000); // be polite to the websites
    }
    console.log('Check finished');
  } finally {
    isRunning = false;
  }
}

function startScheduler() {
  if (!cron.validate(env.cronSchedule)) {
    console.error(`Invalid CRON_SCHEDULE: ${env.cronSchedule}`);
    return;
  }
  cron.schedule(env.cronSchedule, () => {
    runCheck().catch((err) => console.error('Scheduled check failed:', err));
  });
  console.log(`Scheduler started (${env.cronSchedule})`);
}

module.exports = { startScheduler, runCheck };