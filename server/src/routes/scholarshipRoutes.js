const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { list, getOne } = require('../controllers/scholarshipController');

router.use(protect);

router.get('/', list);
router.get('/:id', getOne);

module.exports = router;