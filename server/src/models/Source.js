const mongoose = require('mongoose');

const sourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    type: { type: String, enum: ['official', 'custom'], default: 'official' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    active: { type: Boolean, default: true },
    crawl: { type: Boolean, default: false },   // also open the scheme pages linked from this page
    maxPages: { type: Number, default: 20 },    // limit for linked pages per check
    lastCheckedAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
    lastSummary: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Source', sourceSchema);