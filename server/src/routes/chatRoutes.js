const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const rateLimit = require('../middleware/rateLimiter');
const { ask } = require('../controllers/chatController');

router.use(protect);

router.post(
  '/',
  rateLimit({ windowMs: 10 * 60 * 1000, max: 20, message: 'Too many questions. Please wait a few minutes.' }),
  ask
);

module.exports = router;