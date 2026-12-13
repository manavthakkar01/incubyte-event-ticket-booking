// Enumerations shared by the Mongoose models and the request validators.

const EVENT_CATEGORIES = Object.freeze([
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
  'COMEDY',
  'FESTIVAL',
  'WORKSHOP',
]);

const ROLES = Object.freeze(['USER', 'ADMIN']);

const BOOKING_STATUSES = Object.freeze(['CONFIRMED', 'CANCELLED']);

module.exports = { EVENT_CATEGORIES, ROLES, BOOKING_STATUSES };
