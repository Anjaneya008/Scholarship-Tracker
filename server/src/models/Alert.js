const mongoose = require('mongoose');

// Remembers which alert was already sent so students never get duplicates
const alertSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    scholarship: { type: mongoose.Schema.Types.ObjectId, ref: 'Scholarship', required: true },
    kind: { type: String, enum: ['new', 'deadline_changed', 'reminder'], required: true },
    dedupeKey: { type: String, required: true },
    channel: { type: String, default: 'email' },
  },
  { timestamps: true }
);

alertSchema.index({ user: 1, dedupeKey: 1 }, { unique: true });

module.exports = mongoose.model('Alert', alertSchema);