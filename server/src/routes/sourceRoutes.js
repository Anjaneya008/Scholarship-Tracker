const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { list, add, remove, checkNow } = require('../controllers/sourceController');

router.use(protect);

router.get('/', list);
router.post('/', add);
router.post('/check-now', checkNow); // keep above '/:id' routes
router.delete('/:id', remove);

module.exports = router;