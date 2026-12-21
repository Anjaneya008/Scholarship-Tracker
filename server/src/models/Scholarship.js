const mongoose = require('mongoose');

const scholarshipSchema = new mongoose.Schema(
  {
    source: { type: mongoose.Schema.Types.ObjectId, ref: 'Source', required: true },
    key: { type: String, required: true },
    name: { type: String, required: true },
    provider: { type: String, default: '' },
    description: { type: String, default: '' },
    amount: { type: String, default: '' },
    eligibility: {
      courses: { type: [String], default: [] },
      years: { type: [String], default: [] },
      states: { type: [String], default: [] },
      categories: { type: [String], default: [] },
      genders: { type: [String], default: [] },
      maxIncome: { type: Number, default: null },
      minMarks: { type: Number, default: null },
      disabilityOnly: { type: Boolean, default: false },
      minorityOnly: { type: Boolean, default: false },
      other: { type: String, default: '' },
    },
    documents: { type: [String], default: [] },
    deadline: { type: Date, default: null },
    deadlineText: { type: String, default: '' },
    officialLink: { type: String, default: '' },
    guidelinesUrl: { type: String, default: '' },

    // Review workflow: the crawler creates "pending", students only see "approved"
    reviewStatus: { type: String, enum: ['pending', 'approved', 'hidden'], default: 'pending', index: true },
    locked: { type: Boolean, default: false }, // an admin edited it by hand, the crawler must not overwrite it
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

scholarshipSchema.index({ source: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Scholarship', scholarshipSchema);