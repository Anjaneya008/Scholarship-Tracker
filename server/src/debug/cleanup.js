// npm run cleanup             -> fixes PDF links, then SHOWS which duplicates would be merged
// npm run cleanup -- --apply  -> also merges the duplicates
require('dotenv').config();
const mongoose = require('mongoose');
require('../models/Source');
const Scholarship = require('../models/Scholarship');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { tokens, similar } = require('../services/dedupeService');

const APPLY = process.argv.includes('--apply');
const isPdf = (u) => /\.pdf(\?|$)/i.test(String(u || ''));

const score = (s) => {
  const e = s.eligibility || {};
  return (
    (s.deadline ? 3 : 0) + (s.amount ? 1 : 0) + (s.description ? 1 : 0) + (s.documents || []).length +
    (s.guidelinesUrl ? 1 : 0) +
    ['courses', 'years', 'states', 'categories', 'genders'].filter((k) => (e[k] || []).length).length +
    (e.maxIncome ? 1 : 0) + (e.minMarks ? 1 : 0)
  );
};

function mergeInto(keeper, other) {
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

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // 1. Apply links that point at a PDF move to "guidelines"
  let fixed = 0;
  for (const s of await Scholarship.find().populate('source', 'url')) {
    if (isPdf(s.officialLink)) {
      s.guidelinesUrl = s.guidelinesUrl || s.officialLink;
      s.officialLink = (s.source && s.source.url) || '';
      await s.save();
      fixed += 1;
    }
  }
  console.log(`Fixed ${fixed} apply link(s) that pointed at a PDF`);

  // 2. Find duplicates (only among official sources, never mixing in a student's own links)
  const all = (await Scholarship.find().populate('source', 'name type')).filter(
    (s) => s.source && s.source.type === 'official'
  );
  const sets = all.map((s) => tokens(s.name));
  const parent = all.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      if (similar(sets[i], sets[j])) parent[find(j)] = find(i);
    }
  }

  const groups = {};
  all.forEach((s, i) => (groups[find(i)] = groups[find(i)] || []).push(s));
  const dupGroups = Object.values(groups).filter((g) => g.length > 1);

  console.log(`\n${all.length} scholarships, ${dupGroups.length} duplicate group(s) found\n`);

  let removed = 0;
  for (const g of dupGroups) {
    g.sort((a, b) => score(b) - score(a));
    const keeper = g[0];
    const dupes = g.slice(1);
    const dl = (s) => (s.deadline ? s.deadline.toISOString().slice(0, 10) : 'no deadline');
    console.log(`KEEP:  ${keeper.name}  [${dl(keeper)}]`);
    dupes.forEach((d) => console.log(`  merge: ${d.name}  [${dl(d)}]`));

    if (!APPLY) continue;

    dupes.forEach((d) => mergeInto(keeper, d));
    await keeper.save();

    for (const d of dupes) {
      for (const a of await Application.find({ scholarship: d._id })) {
        try {
          a.scholarship = keeper._id;
          await a.save();
        } catch (err) {
          if (err.code === 11000) await a.deleteOne(); // the student already saved the kept one
          else throw err;
        }
      }
      await Notification.updateMany({ scholarship: d._id }, { scholarship: keeper._id });
      await Scholarship.deleteOne({ _id: d._id });
      removed += 1;
    }
  }

  console.log(APPLY ? `\nMerged and removed ${removed} duplicate(s).` : '\nDry run only. To merge these, run: npm run cleanup -- --apply');
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());