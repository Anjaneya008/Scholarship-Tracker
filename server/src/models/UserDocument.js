const mongoose = require('mongoose');

// Which documents a student has. Only the name and dates are kept, never a file or a document number.
const userDocumentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    key: { type: String, required: true }, // catalog key, or "custom_..." for their own
    name: { type: String, required: true },
    expiresOn: { type: Date, default: null },
  },
  { timestamps: true }
);

userDocumentSchema.index({ user: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('UserDocument', userDocumentSchema);