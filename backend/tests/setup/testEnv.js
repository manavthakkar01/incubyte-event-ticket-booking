// Runs before each test file (Jest `setupFiles`), before the app is required.
// Tests never use MONGODB_URI: they connect to TEST_MONGODB_URI (see tests/helpers/db.js).
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-that-is-long-enough-1234567890';
process.env.JWT_EXPIRES_IN = '1h';
process.env.BCRYPT_SALT_ROUNDS = '4';
