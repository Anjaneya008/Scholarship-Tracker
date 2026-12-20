const router = require('express').Router();
const { overview } = require('../controllers/publicController');

router.get('/overview', overview);

module.exports = router;