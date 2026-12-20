const mongoose = require('mongoose');

// A scholarship a student saved, how far they got, and which documents they have ready
const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scholarship: { type: mongoose.Schema.Types.ObjectId, ref: 'Scholarship', required: true },
    status: { type: String, enum: ['saved', 'applied', 'won', 'rejected'], default: 'saved' },
    checkedDocs: { type: [String], default: [] },
  },
  { timestamps: true }
);

applicationSchema.index({ user: 1, scholarship: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);