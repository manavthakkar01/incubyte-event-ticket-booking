/**
 * Runs once before the whole suite.
 *
 * By default it starts a real `mongod` as a single-node REPLICA SET using
 * mongodb-memory-server, so multi-document transactions behave exactly as on Atlas.
 * The binary is downloaded on first run and cached.
 *
 * Set TEST_MONGODB_URI to use your own replica set instead (local Docker or an Atlas
 * test database). Its database name must contain "test", because tests empty it.
 */
require('dotenv').config();
const { MongoMemoryReplSet } = require('mongodb-memory-server');

module.exports = async () => {
  if (process.env.TEST_MONGODB_URI) return;

  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  globalThis.__MONGO_REPLSET__ = replSet;
  // Read by tests/helpers/db.js (Jest runs in-band, so tests share this process environment).
  process.env.TEST_MONGODB_URI = replSet.getUri('eventflow_test');
};
