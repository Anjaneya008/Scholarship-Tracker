const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    profile: {
      course: { type: String, default: '' },
      year: { type: String, default: '' },
      state: { type: String, default: '' },
      category: { type: String, default: '' },
      gender: { type: String, default: '' },     // Female | Male | Other
      income: { type: String, default: '' },     // annual family income in rupees
      marks: { type: String, default: '' },      // last exam percentage
      disability: { type: String, default: '' }, // yes | no | ''
      minority: { type: String, default: '' },   // yes | no | ''
    },
    emailAlerts: { type: Boolean, default: true },
    onboarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);