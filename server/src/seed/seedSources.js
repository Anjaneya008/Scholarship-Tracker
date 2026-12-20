const connectDB = require('../config/db');
const mongoose = require('mongoose');
const Source = require('../models/Source');
const sources = require('./sources.json');

(async () => {
  await connectDB();
  for (const s of sources) {
    await Source.findOneAndUpdate(
      { url: s.url, type: 'official' },
      { name: s.name, url: s.url, type: 'official', addedBy: null, active: true },
      { upsert: true, new: true }
    );
    console.log(`Seeded: ${s.name}`);
  }
  await mongoose.disconnect();
  console.log('Done');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});