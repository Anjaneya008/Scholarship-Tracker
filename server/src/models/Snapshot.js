const mongoose = require('mongoose');

// One snapshot per source = "the last version" we compare against
const snapshotSchema = new mongoose.Schema(
  {
    source: { type: mongoose.Schema.Types.ObjectId, ref: 'Source', required: true, unique: true },
    contentHash: { type: String, required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Snapshot', snapshotSchema);