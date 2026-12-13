const { Router } = require('express');
const bookingController = require('../controllers/bookingController');
const authenticate = require('../middleware/authenticate');
const asyncHandler = require('../utils/asyncHandler');

const router = Router();

router.use(authenticate);
router.get('/me', asyncHandler(bookingController.listMine));
router.post('/:id/cancel', asyncHandler(bookingController.cancel));

module.exports = router;
