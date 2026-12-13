const { User } = require('../models');
const AppError = require('../utils/AppError');
const { isDuplicateKeyError } = require('../utils/mongo');
const { toUserDTO } = require('../utils/serializers');
const { signToken } = require('./tokenService');

const INVALID_CREDENTIALS = 'Invalid email or password';

const buildSession = (user) => ({ token: signToken(user), user: toUserDTO(user) });

/** Creates a USER account. Admin accounts are only created by the seed script. */
const register = async ({ name, email, password }) => {
  try {
    // The model's pre-save hook hashes the password with bcrypt.
    const user = await User.create({ name, email, password, role: 'USER' });
    return buildSession(user);
  } catch (error) {
    if (isDuplicateKeyError(error, 'email')) {
      throw AppError.conflict(
        'EMAIL_ALREADY_REGISTERED',
        'An account with this email already exists',
      );
    }
    throw error;
  }
};

/** Same error for unknown email and wrong password, so accounts cannot be enumerated. */
const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user ? await user.comparePassword(password) : false;
  if (!passwordMatches) {
    throw AppError.unauthorized('INVALID_CREDENTIALS', INVALID_CREDENTIALS);
  }
  return buildSession(user);
};

module.exports = { register, login };
