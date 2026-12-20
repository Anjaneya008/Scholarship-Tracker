const connectDB = require('../config/db');
const mongoose = require('mongoose');
const Source = require('../models/Source');
const sources = require('./sources.json');

(async () => {
  await connectDB();
  for (const s of sources) {
    await Source.findOneAndUpdate(
      { url: s.url, type: 'official' },
      {
        name: s.name,
        url: s.url,
        type: 'official',
        addedBy: null,
        active: true,
        crawl: s.crawl === true,
        maxPages: Number(s.maxPages) || 20,
      },
      { upsert: true, returnDocument: 'after' }
    );
    console.log(`Seeded: ${s.name}${s.crawl ? ' (crawl)' : ''}`);
  }
  await mongoose.disconnect();
  console.log('Done');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});