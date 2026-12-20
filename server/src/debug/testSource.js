// npm run debug:source                -> tests the first active source
// npm run debug:source -- <url>       -> tests one specific page
// Nothing is saved to the database.
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Source = require('../models/Source');
const { fetchPageText } = require('../services/scraperService');
const { extractScholarships } = require('../services/aiExtractor');

(async () => {
  let url = process.argv[2];

  if (!url) {
    await connectDB();
    const source = await Source.findOne({ active: true });
    if (!source) {
      console.log('No active sources in the database. Run: npm run seed');
      return;
    }
    url = source.url;
  }

  console.log('Testing:', url);
  const text = await fetchPageText(url);
  console.log(`Fetched ${text.length} characters of text`);
  console.log('--- first 600 characters ---');
  console.log(text.slice(0, 600));
  console.log('----------------------------');

  if (text.length < 200) {
    console.log('PROBLEM: almost no text. This page probably needs JavaScript to load.');
    return;
  }

  const items = await extractScholarships(text, url);
  console.log(`AI found ${items.length} scholarship(s)`);
  items.forEach((i) => console.log(`- ${i.name} | deadline: ${i.deadline || i.deadlineText || 'none'}`));
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());
