const { Router } = require('express');
const adminController = require('../controllers/adminController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/stats', asyncHandler(adminController.stats));

module.exports = router;
