const mongoose = require('mongoose');
const { connectDatabase, disconnectDatabase } = require('../../src/config/database');
const { User, Event, Booking } = require('../../src/models');

/**
 * Connects to the dedicated test database and refuses to continue unless its
 * name contains "test", so a misconfigured URI can never wipe real data.
 */
const connectTestDatabase = async () => {
  const uri = process.env.TEST_MONGODB_URI;
  if (!uri) throw new Error('TEST_MONGODB_URI was not set by tests/setup/globalSetup.js');
  await connectDatabase(uri);
  const name = mongoose.connection.name;
  if (!/test/i.test(name)) {
    await disconnectDatabase();
    throw new Error(
      `Refusing to run tests against "${name}": the database name must contain "test".`,
    );
  }
};

/** Removes every document the tests created (indexes are kept). */
const clearDatabase = () =>
  Promise.all([User.deleteMany({}), Event.deleteMany({}), Booking.deleteMany({})]);

const closeTestDatabase = async () => {
  await clearDatabase();
  await disconnectDatabase();
};

/** Standard lifecycle for integration test files. */
const useTestDatabase = () => {
  beforeAll(connectTestDatabase);
  beforeEach(clearDatabase);
  afterAll(closeTestDatabase);
};

module.exports = { useTestDatabase, clearDatabase, User, Event, Booking };
