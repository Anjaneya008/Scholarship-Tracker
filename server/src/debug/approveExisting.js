// Marks every scholarship that has no review status yet as approved
require('dotenv').config();
const mongoose = require('mongoose');
const Scholarship = require('../models/Scholarship');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const r = await Scholarship.updateMany(
    { reviewStatus: { $exists: false } },
    { $set: { reviewStatus: 'approved' } }
  );
  console.log(`Marked ${r.modifiedCount} existing scholarship(s) as approved`);
})()
  .catch((err) => console.error('FAILED:', err.message))
  .finally(() => mongoose.disconnect());