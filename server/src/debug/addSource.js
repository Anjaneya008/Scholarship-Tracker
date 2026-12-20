// npm run source:add -- "Name" https://url [crawl true|false] [maxPages]
require('dotenv').config();
const mongoose = require('mongoose');
const Source = require('../models/Source');

(async () => {
  const [name, url, crawl, maxPages] = process.argv.slice(2);
  if (!name || !url) {
    console.log('Usage: npm run source:add -- "Name" https://url [true|false] [maxPages]');
    return;
  }
  await mongoose.connect(process.env.MONGO_URI);
  await Source.findOneAndUpdate(
    { url, type: 'official' },
    { name, url, type: 'official', addedBy: null, active: true, crawl: crawl === 'true', maxPages: Number(maxPages) || 20 },
    { upsert: true, returnDocument: 'after' }
  );
  console.log(`Saved source: ${name} (crawl=${crawl === 'true'})`);
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());