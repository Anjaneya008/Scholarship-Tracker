// Simple in-memory limiter (fine for one server). Protects your free Groq quota.
const hits = new Map();

module.exports = function rateLimit({ windowMs, max, message }) {
  return (req, res, next) => {
    const key = String((req.user && req.user._id) || req.ip);
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      return res.status(429).json({ message });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
};