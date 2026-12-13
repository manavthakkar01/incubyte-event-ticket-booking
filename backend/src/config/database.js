const mongoose = require('mongoose');

// Unknown fields in query filters are ignored rather than passed to MongoDB.
mongoose.set('strictQuery', true);

let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  const { connection } = mongoose;
  const quiet = process.env.NODE_ENV === 'test';
  connection.on('disconnected', () => !quiet && console.warn('MongoDB disconnected'));
  connection.on('reconnected', () => !quiet && console.info('MongoDB reconnected'));
  connection.on('error', (error) => console.error('MongoDB connection error:', error.message));
};

/** Creates the unique and search indexes declared on the models (idempotent). */
const ensureIndexes = async () => {
  // Required lazily so this module has no load-order dependency on the models.
  const { User, Event, Booking } = require('../models');
  await Promise.all([User.init(), Event.init(), Booking.init()]);
};

/**
 * Connects to MongoDB and builds indexes. Resolves only when the database is usable,
 * so callers (server.js, tests, seed) can await it before doing anything else.
 */
const connectDatabase = async (uri) => {
  if (!uri) throw new Error('A MongoDB connection string is required (MONGODB_URI)');
  attachConnectionListeners();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await ensureIndexes();
  return mongoose.connection;
};

const disconnectDatabase = () => mongoose.disconnect();

module.exports = { connectDatabase, disconnectDatabase };
