require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const FIX = process.argv.includes('--fix');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const users = await User.find().select('email onboarded profile').lean();
  for (const u of users) {
    const p = u.profile || {};
    console.log(`${u.email} | onboarded: ${u.onboarded} | course: ${p.course || '-'} | year: ${p.year || '-'} | state: ${p.state || '-'} | category: ${p.category || '-'} | gender: ${p.gender || '-'}`);
  }
  if (FIX) {
    let n = 0;
    for (const u of users) {
      const p = u.profile || {};
      if (!u.onboarded && p.course && p.year && p.state && p.category && p.gender) {
        await User.updateOne({ _id: u._id }, { onboarded: true });
        n += 1;
      }
    }
    console.log(`\nMarked ${n} user(s) as onboarded`);
  }
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());
