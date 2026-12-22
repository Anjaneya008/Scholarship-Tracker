const UserDocument = require('../models/UserDocument');
const { CATALOG, findCatalog, matchCatalogKey } = require('../services/documentCatalog');
const { describeDocument, parseExpiry } = require('../services/documentService');
const { asyncHandler, httpError, normalizeKey } = require('../utils/helpers');

const KEY_RE = /^[a-z0-9_-]{1,80}$/;
const MAX_CUSTOM = 40;

function makeCustomKey(name) {
  const slug = normalizeKey(name).replace(/\s+/g, '-').slice(0, 60);
  // Names in other scripts (for example Hindi) have no latin letters, so use a unique suffix
  return `custom_${slug || Date.now().toString(36)}`;
}

function saveDoc(userId, key, name, expiresOn) {
  const update = { $setOnInsert: { name } };
  if (expiresOn !== undefined) update.$set = { expiresOn };
  return UserDocument.findOneAndUpdate({ user: userId, key }, update, { upsert: true, returnDocument: 'after' });
}

exports.list = asyncHandler(async (req, res) => {
  const docs = await UserDocument.find({ user: req.user._id }).sort({ createdAt: 1 });
  res.json({
    catalog: CATALOG.map(({ key, name, mayExpire }) => ({ key, name, mayExpire })),
    documents: docs.map(describeDocument),
  });
});

// Tick a catalog document, or change its expiry date. Works on existing custom ones too.
exports.setOne = asyncHandler(async (req, res) => {
  const { key } = req.params;
  if (!KEY_RE.test(key)) throw httpError(400, 'Invalid document');

  const cat = findCatalog(key);
  const existing = await UserDocument.findOne({ user: req.user._id, key });
  if (!cat && !existing) throw httpError(404, 'Document not found');

  const doc = await saveDoc(req.user._id, key, cat ? cat.name : existing.name, parseExpiry(req.body.expiresOn));
  res.json({ document: describeDocument(doc) });
});

// Add a document that is not in the catalog
exports.addCustom = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  if (!name) throw httpError(400, 'Enter a document name');
  const expiresOn = parseExpiry(req.body.expiresOn);

  // "Income proof" is the same thing as the catalog's income certificate
  const matched = matchCatalogKey(name);
  const cat = matched ? findCatalog(matched) : null;
  const key = matched || makeCustomKey(name);

  if (!cat) {
    const count = await UserDocument.countDocuments({ user: req.user._id, key: /^custom_/ });
    if (count >= MAX_CUSTOM) throw httpError(400, `You can add up to ${MAX_CUSTOM} custom documents`);
  }

  const doc = await saveDoc(req.user._id, key, cat ? cat.name : name, expiresOn);
  res.status(201).json({ document: describeDocument(doc) });
});

exports.remove = asyncHandler(async (req, res) => {
  const { key } = req.params;
  if (!KEY_RE.test(key)) throw httpError(400, 'Invalid document');
  await UserDocument.deleteOne({ user: req.user._id, key });
  res.json({ message: 'Removed' });
});