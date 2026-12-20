require('dotenv').config();
const mongoose = require('mongoose');
const Source = require('../models/Source');
const Scholarship = require('../models/Scholarship');
const PageSnapshot = require('../models/PageSnapshot');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const sources = await Source.find();
  const all = await Scholarship.find();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const open = all.filter((s) => !s.deadline || s.deadline >= today);

  console.log(`\nScholarships in database: ${all.length}  (open or no deadline: ${open.length}, closed: ${all.length - open.length})`);

  for (const src of sources) {
    const count = all.filter((s) => String(s.source) === String(src._id)).length;
    const pages = await PageSnapshot.countDocuments({ source: src._id });
    console.log(`\n${src.name}`);
    console.log(`  url:          ${src.url}`);
    console.log(`  crawl:        ${src.crawl} (max ${src.maxPages})`);
    console.log(`  pages read:   ${pages}`);
    console.log(`  scholarships: ${count}`);
    console.log(`  last checked: ${src.lastCheckedAt || 'never'}`);
    console.log(`  summary:      ${src.lastSummary || '-'}`);
    console.log(`  error:        ${src.lastError || 'none'}`);
  }

  console.log('\nAll scholarships:');
  all.forEach((s) =>
    console.log(` - ${s.name} | deadline: ${s.deadline ? s.deadline.toISOString().slice(0, 10) : 'none'}`)
  );
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());
