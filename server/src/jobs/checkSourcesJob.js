const cron = require('node-cron');
const env = require('../config/env');
const Source = require('../models/Source');
const Scholarship = require('../models/Scholarship');
const User = require('../models/User');
const { fetchPage } = require('../services/scraperService');
const { pickLinks } = require('../services/crawlerService');
const { detectChange, saveSnapshot } = require('../services/changeDetector');
const { extractScholarships } = require('../services/aiExtractor');
const { matchesProfile, isActive } = require('../services/matcherService');
const { notifyUser } = require('../services/notificationService');
const { tokens, similar } = require('../services/dedupeService');
const { normalizeKey, sleep } = require('../utils/helpers');

let isRunning = false;

const MAIN_PAGE_CHUNKS = 10;  // the list page is read in full
const LINKED_PAGE_CHUNKS = 3; // linked guideline pages: the first ~18,000 characters are enough

const toArray = (v) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);
const toNumber = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);
const isPdf = (u) => /\.pdf(\?|$)/i.test(String(u || ''));

function safeUrl(v) {
  try {
    const u = new URL(String(v));
    return ['http:', 'https:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}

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

function buildData(source, item, pageUrl) {
  const e = item.eligibility || {};

  // A PDF is a guideline document, not an application page
  const aiLink = safeUrl(item.officialLink);
  const applyLink = aiLink && !isPdf(aiLink) ? aiLink : '';
  const guidelinesUrl = aiLink && isPdf(aiLink) ? aiLink : isPdf(pageUrl) ? pageUrl : '';

  return {
    source: source._id,
    key: normalizeKey(item.name),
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
    deadline: parseDeadline(item.deadline),
    deadlineText: item.deadlineText || '',
    officialLink: applyLink || source.url,
    hasOwnLink: !!applyLink,
    guidelinesUrl,
  };
}

// Update only with values that are not empty, so a list page without a deadline
// never wipes a deadline found earlier on the scheme's own page
function applyUpdate(existing, data, pageUrl) {
  ['provider', 'description', 'amount', 'deadlineText'].forEach((k) => {
    if (!isEmpty(data[k])) existing[k] = data[k];
  });

  if (data.hasOwnLink) existing.officialLink = data.officialLink;
  else if (!existing.officialLink || isPdf(existing.officialLink)) existing.officialLink = data.officialLink;
  if (data.guidelinesUrl) existing.guidelinesUrl = data.guidelinesUrl;

  if (!isEmpty(data.documents)) existing.documents = data.documents;
  // A PDF guideline may carry last year's date, so it can only move the deadline later, never earlier
  if (data.deadline && (!isPdf(pageUrl) || !existing.deadline || data.deadline > existing.deadline)) {
    existing.deadline = data.deadline;
  }

  const e = data.eligibility;
  ['courses', 'years', 'states', 'categories', 'genders'].forEach((k) => {
    if (!isEmpty(e[k])) existing.eligibility[k] = e[k];
  });
  if (e.maxIncome) existing.eligibility.maxIncome = e.maxIncome;
  if (e.minMarks) existing.eligibility.minMarks = e.minMarks;
  if (e.disabilityOnly) existing.eligibility.disabilityOnly = true;
  if (e.minorityOnly) existing.eligibility.minorityOnly = true;
  if (!isEmpty(e.other)) existing.eligibility.other = e.other;
}

// Same scheme can show up on several pages under different names.
// For official sources, look for a similar name across ALL official sources before creating a new record.
async function findExisting(source, data) {
  const exact = await Scholarship.findOne({ source: source._id, key: data.key });
  if (exact || source.type !== 'official') return exact;

  const officialIds = (await Source.find({ type: 'official' }).select('_id')).map((s) => s._id);
  const candidates = await Scholarship.find({ source: { $in: officialIds } }).select('name');
  const target = tokens(data.name);
  const hit = candidates.find((c) => similar(target, tokens(c.name)));
  return hit ? Scholarship.findById(hit._id) : null;
}

async function processScholarships(source, items, pageUrl) {
  for (const item of items) {
    if (!item || !item.name) continue;

    const data = buildData(source, item, pageUrl);
    const existing = await findExisting(source, data);

    if (!existing) {
      const { hasOwnLink, ...doc } = data;
      const created = await Scholarship.create(doc);
      await notifyMatches(source, created, 'new');
    } else {
      const oldTime = existing.deadline ? existing.deadline.getTime() : null;
      applyUpdate(existing, data, pageUrl);
      await existing.save();
      const newTime = existing.deadline ? existing.deadline.getTime() : null;
      if (newTime && oldTime && oldTime !== newTime) {
        await notifyMatches(source, existing, 'deadline_changed');
      }
    }
  }
}

// Reads one page. Skips the AI step when the page has not changed since last time.
async function processPage(source, url, maxChunks) {
  const page = await fetchPage(url);
  if (page.text.length < 200) {
    throw new Error('Page returned almost no text (it may need JavaScript to load, or it is a scanned PDF)');
  }

  const { changed, hash } = await detectChange(source, url, page.text);
  let found = 0;

  if (changed) {
    console.log(`  reading: ${url}`);
    const items = await extractScholarships(page.text, url, { maxChunks });
    await processScholarships(source, items, url);
    if (items.failedParts) {
      console.log(`  incomplete (${items.failedParts} part(s) failed), will retry on the next run`);
    } else {
      await saveSnapshot(source, url, hash);
    }
    found = items.length;
  }

  return { page, changed, found };
}

async function checkSource(source) {
  try {
    const main = await processPage(source, source.url, MAIN_PAGE_CHUNKS);
    const stats = { pages: 1, changed: main.changed ? 1 : 0, found: main.found, errors: 0 };

    if (source.crawl) {
      const links = pickLinks(main.page.links, source.url, source.maxPages || 20);
      console.log(`  ${source.name}: following ${links.length} linked page(s)`);
      for (const link of links) {
        await sleep(2000); // be polite to the website
        try {
          const r = await processPage(source, link, LINKED_PAGE_CHUNKS);
          stats.pages += 1;
          if (r.changed) stats.changed += 1;
          stats.found += r.found;
        } catch (err) {
          stats.errors += 1;
          console.error(`  skipped ${link}: ${err.message}`);
        }
      }
    }

    source.lastCheckedAt = new Date();
    source.lastError = '';
    source.lastSummary = `Pages read: ${stats.pages}, changed: ${stats.changed}, scholarships found: ${stats.found}, page errors: ${stats.errors}`;
    await source.save();
    console.log(`Done: ${source.name} -> ${source.lastSummary}`);
  } catch (err) {
    console.error(`Error checking ${source.name}:`, err.message);
    source.lastCheckedAt = new Date();
    source.lastError = err.message;
    source.lastSummary = '';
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
      await sleep(2000);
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
  cron.schedule(
    env.cronSchedule,
    () => {
      runCheck().catch((err) => console.error('Scheduled check failed:', err));
    },
    { timezone: env.timezone }
  );
  console.log(`Scheduler started (${env.cronSchedule})`);
}

module.exports = { startScheduler, runCheck };