const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { list, markRead, markAllRead } = require('../controllers/notificationController');

router.use(protect);

router.get('/', list);
router.post('/read-all', markAllRead);
router.post('/:id/read', markRead);

module.exports = router;