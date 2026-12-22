const env = require('../config/env');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

// "XYZ Foundation Scholarship 2026!" -> "xyz foundation scholarship 2026"
const normalizeKey = (s) =>
  String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Only allow public http(s) links (blocks localhost / private network addresses)
const isSafeHttpUrl = (value) => {
  try {
    const u = new URL(value);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local')) return false;
    if (/^(127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

// The user object we send to the frontend
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  profile: u.profile,
  emailAlerts: u.emailAlerts,
  isAdmin: env.adminEmails.includes(u.email),
  onboarded: !!u.onboarded,
});

module.exports = { asyncHandler, httpError, normalizeKey, sleep, isSafeHttpUrl, publicUser };