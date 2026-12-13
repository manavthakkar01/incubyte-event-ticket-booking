const jwt = require('jsonwebtoken');
const env = require('../config/env');

const ALGORITHM = 'HS256';

const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: env.JWT_EXPIRES_IN,
  });

/** Returns the token payload or throws if the token is invalid, expired or malformed. */
const verifyToken = (token) => {
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
  if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
    throw new Error('Token payload is missing a subject');
  }
  return payload;
};

module.exports = { signToken, verifyToken };
