const mongoose = require('mongoose');

// One record per page we read, so unchanged pages are skipped on the next run
const pageSnapshotSchema = new mongoose.Schema(
  {
    source: { type: mongoose.Schema.Types.ObjectId, ref: 'Source', required: true },
    url: { type: String, required: true },
    contentHash: { type: String, required: true },
  },
  { timestamps: true }
);

pageSnapshotSchema.index({ source: 1, url: 1 }, { unique: true });

module.exports = mongoose.model('PageSnapshot', pageSnapshotSchema);