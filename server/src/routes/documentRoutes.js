const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { list, setOne, addCustom, remove } = require('../controllers/documentController');

router.use(protect);

router.get('/', list);
router.post('/', addCustom);
router.put('/:key', setOne);
router.delete('/:key', remove);

module.exports = router;