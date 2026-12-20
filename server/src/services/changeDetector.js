const crypto = require('crypto');
const PageSnapshot = require('../models/PageSnapshot');

const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');

// Compare a page with the last version we processed (does NOT save yet)
async function detectChange(source, url, newText) {
  const hash = sha(newText);
  const prev = await PageSnapshot.findOne({ source: source._id, url });

  if (!prev) return { changed: true, isFirstRun: true, hash };
  return { changed: prev.contentHash !== hash, isFirstRun: false, hash };
}

// Save only after processing succeeded, so a failed AI call is retried on the next run
async function saveSnapshot(source, url, hash) {
  await PageSnapshot.findOneAndUpdate(
    { source: source._id, url },
    { contentHash: hash },
    { upsert: true, returnDocument: 'after' }
  );
}

module.exports = { detectChange, saveSnapshot };