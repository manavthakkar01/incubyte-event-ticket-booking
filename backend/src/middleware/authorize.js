const AppError = require('../utils/AppError');

/** Role-based access control. Must run after `authenticate`. */
const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden('FORBIDDEN', 'You do not have permission to perform this action'),
      );
    }
    return next();
  };

module.exports = authorize;
