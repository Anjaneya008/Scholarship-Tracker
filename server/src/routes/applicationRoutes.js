const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const { list, upsert, updateChecklist, remove } = require('../controllers/applicationController');

router.use(protect);

router.get('/', list);
router.put('/:scholarshipId/checklist', updateChecklist);
router.put('/:scholarshipId', upsert);
router.delete('/:scholarshipId', remove);

module.exports = router;