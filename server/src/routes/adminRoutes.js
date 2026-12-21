const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const c = require('../controllers/adminController');

router.use(protect, requireAdmin);

router.get('/stats', c.stats);
router.get('/scholarships', c.list);
router.post('/scholarships/bulk-status', c.bulkStatus);
router.put('/scholarships/:id', c.update);
router.post('/scholarships/:id/status', c.setStatus);
router.post('/scholarships/:id/merge', c.merge);
router.delete('/scholarships/:id', c.remove);

module.exports = router;