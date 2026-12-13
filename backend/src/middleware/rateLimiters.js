const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/** Slows down credential stuffing / brute-force attempts on auth endpoints. */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many attempts. Please try again in a few minutes.',
    },
  },
});

module.exports = { authRateLimiter };
