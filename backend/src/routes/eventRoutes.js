const { Router } = require('express');
const eventController = require('../controllers/eventController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const {
  createEventSchema,
  updateEventSchema,
  addSeatsSchema,
  searchEventsSchema,
} = require('../validators/eventValidators');
const { bookTicketsSchema } = require('../validators/bookingValidators');

const router = Router();
const adminOnly = [authenticate, authorize('ADMIN')];

// Browsing is public so visitors can discover events before signing up.
// Anything that changes data requires a token (and the ADMIN role where noted).
router.get('/', asyncHandler(eventController.listUpcoming));
router.get(
  '/search',
  validate({ query: searchEventsSchema }),
  asyncHandler(eventController.search),
);
router.get('/:id', asyncHandler(eventController.getById));

router.post(
  '/',
  ...adminOnly,
  validate({ body: createEventSchema }),
  asyncHandler(eventController.create),
);
router.put(
  '/:id',
  ...adminOnly,
  validate({ body: updateEventSchema }),
  asyncHandler(eventController.update),
);
router.delete('/:id', ...adminOnly, asyncHandler(eventController.remove));
router.post(
  '/:id/add-seats',
  ...adminOnly,
  validate({ body: addSeatsSchema }),
  asyncHandler(eventController.addSeats),
);

router.post(
  '/:id/book',
  authenticate,
  validate({ body: bookTicketsSchema }),
  asyncHandler(eventController.book),
);

module.exports = router;
