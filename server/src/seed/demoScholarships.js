// npm run seed:demo        -> adds sample scholarships so you can test the UI
// node src/seed/demoScholarships.js clear   -> removes them again
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Source = require('../models/Source');
const Scholarship = require('../models/Scholarship');
const { normalizeKey } = require('../utils/helpers');

const DEMO_URL = 'https://example.com/demo-scholarships';

const inDays = (n) => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
};

const demo = [
  {
    name: '[DEMO] Merit Scholarship for Engineering Students',
    provider: 'Sample Foundation',
    description: 'Yearly support for engineering students with strong marks.',
    amount: '₹50,000 per year',
    eligibility: { courses: ['Engineering'], years: ['2', '3'], states: [], categories: [], other: 'Minimum 75% in the last exam' },
    documents: ['Marksheet', 'Income certificate', 'Aadhaar card'],
    days: 3,
  },
  {
    name: '[DEMO] State Support Scholarship (Karnataka)',
    provider: 'Sample State Department',
    description: 'Fee support for students studying in Karnataka.',
    amount: '₹25,000',
    eligibility: { courses: [], years: [], states: ['Karnataka'], categories: ['General', 'OBC'], other: '' },
    documents: ['Domicile certificate', 'Fee receipt'],
    days: 7,
  },
  {
    name: '[DEMO] SC/ST Higher Education Grant',
    provider: 'Sample Ministry',
    description: 'Grant covering tuition and living costs.',
    amount: '₹1,00,000',
    eligibility: { courses: [], years: [], states: [], categories: ['SC', 'ST'], other: '' },
    documents: ['Caste certificate', 'Income certificate'],
    days: 20,
  },
  {
    name: '[DEMO] Women in Science Fellowship',
    provider: 'Sample Science Trust',
    description: 'Fellowship for women pursuing science degrees.',
    amount: '₹60,000 per year',
    eligibility: { courses: ['Science'], years: [], states: [], categories: [], other: 'Women students only' },
    documents: ['Marksheet', 'Bonafide certificate'],
    days: 45,
  },
  {
    name: '[DEMO] Open Merit Award for All Students',
    provider: 'Sample Education Society',
    description: 'One-time award open to every college student.',
    amount: '₹10,000',
    eligibility: { courses: [], years: [], states: [], categories: [], other: '' },
    documents: ['College ID'],
    days: 60,
  },
];

(async () => {
  await connectDB();

  if (process.argv[2] === 'clear') {
    const src = await Source.findOne({ url: DEMO_URL });
    if (src) {
      await Scholarship.deleteMany({ source: src._id });
      await Source.deleteOne({ _id: src._id });
    }
    console.log('Demo data removed');
  } else {
    // active:false so the scheduler never tries to scrape this fake page
    const source = await Source.findOneAndUpdate(
      { url: DEMO_URL },
      { name: 'Demo data (sample)', url: DEMO_URL, type: 'official', addedBy: null, active: false },
      { upsert: true, new: true }
    );

    for (const d of demo) {
      const { days, ...rest } = d;
      await Scholarship.findOneAndUpdate(
        { source: source._id, key: normalizeKey(d.name) },
        {
          ...rest,
          source: source._id,
          key: normalizeKey(d.name),
          deadline: inDays(days),
          deadlineText: '',
          officialLink: 'https://example.com/apply',
        },
        { upsert: true, new: true }
      );
      console.log(`Seeded: ${d.name}`);
    }
    console.log('Done');
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});