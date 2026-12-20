const crypto = require('crypto');
const Snapshot = require('../models/Snapshot');

const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');

// Compare new page text with the last saved version (does NOT save yet)
async function detectChange(source, newText) {
  const hash = sha(newText);
  const prev = await Snapshot.findOne({ source: source._id });

  if (!prev) return { changed: true, isFirstRun: true, hash };
  if (prev.contentHash === hash) return { changed: false, isFirstRun: false, hash };
  return { changed: true, isFirstRun: false, hash };
}

// Save the new version only after processing succeeded,
// so a failed AI call is retried on the next run instead of being lost
async function saveSnapshot(source, text, hash) {
  await Snapshot.findOneAndUpdate(
    { source: source._id },
    { contentHash: hash, text },
    { upsert: true, new: true }
  );
}

module.exports = { detectChange, saveSnapshot };