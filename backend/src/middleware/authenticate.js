const { User } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { isObjectId } = require('../utils/mongo');
const { verifyToken } = require('../services/tokenService');

const invalidToken = () =>
  AppError.unauthorized('INVALID_TOKEN', 'Authentication token is invalid or expired');

const extractBearerToken = (header) => {
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
};

/**
 * Requires a valid JWT. The user is re-loaded from the database so a deleted
 * user, or a changed role, takes effect immediately rather than when the token expires.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    throw AppError.unauthorized('AUTH_REQUIRED', 'Authentication token is missing');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw invalidToken();
  }

  if (!isObjectId(payload.sub)) throw invalidToken();
  const user = await User.findById(payload.sub).lean();
  if (!user) throw invalidToken();

  req.user = { id: String(user._id), name: user.name, email: user.email, role: user.role };
  next();
});

module.exports = authenticate;
