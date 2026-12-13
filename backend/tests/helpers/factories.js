const { User, Event } = require('./db');
const { signToken } = require('../../src/services/tokenService');

let sequence = 0;
const nextId = () => {
  sequence += 1;
  return sequence;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const daysFromNow = (days) => new Date(Date.now() + days * DAY_MS);

const DEFAULT_PASSWORD = 'Password123';

/** A valid ObjectId that matches no document. */
const UNKNOWN_ID = '000000000000000000000000';

/** Creates a user; the model's pre-save hook hashes the password. */
const createUser = ({ role = 'USER', password = DEFAULT_PASSWORD, ...overrides } = {}) => {
  const n = nextId();
  return User.create({
    name: `Test User ${n}`,
    email: `user${n}@example.com`,
    password,
    role,
    ...overrides,
  });
};

/** Returns a user plus a ready-to-use Authorization header value. */
const createUserWithToken = async (options) => {
  const user = await createUser(options);
  return { user, auth: `Bearer ${signToken(user)}` };
};

/** A valid POST /api/events body (API field names). */
const eventPayload = (overrides = {}) => {
  const n = nextId();
  return {
    code: `EVT-${n}`,
    name: `Sample Event ${n}`,
    venue: 'Town Hall, Ahmedabad',
    category: 'CONCERT',
    startsAt: daysFromNow(10).toISOString(),
    ticketPrice: 500,
    availableSeats: 100,
    ...overrides,
  };
};

/**
 * Inserts an event directly, bypassing API validation (e.g. to create past events).
 * Accepts API-style overrides (code, startsAt, ticketPrice, availableSeats).
 */
const createEvent = (overrides = {}) => {
  const { code, startsAt, ticketPrice, availableSeats, ...rest } = eventPayload(overrides);
  return Event.create({
    ...rest,
    eventCode: code,
    date: new Date(startsAt),
    price: ticketPrice,
    totalSeats: availableSeats,
    availableSeats,
  });
};

module.exports = {
  DEFAULT_PASSWORD,
  UNKNOWN_ID,
  daysFromNow,
  createUser,
  createUserWithToken,
  eventPayload,
  createEvent,
};
