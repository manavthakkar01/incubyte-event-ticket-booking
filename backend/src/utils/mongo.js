const mongoose = require('mongoose');

const DUPLICATE_KEY_ERROR = 11000;

/** True for a unique-index violation, optionally on a specific field. */
const isDuplicateKeyError = (error, field) => {
  if (error?.code !== DUPLICATE_KEY_ERROR) return false;
  if (!field) return true;
  return Boolean(error.keyPattern?.[field] ?? error.keyValue?.[field]);
};

/** Route params are user input: anything that is not a valid ObjectId cannot match a document. */
const isObjectId = (value) => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

/** Escapes regex metacharacters so user search text is matched literally (no ReDoS / injection). */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Runs `work(session)` inside a MongoDB transaction and returns its result.
 * The driver's withTransaction() commits on success, aborts on any thrown error,
 * and retries the whole callback on transient errors such as write conflicts
 * between concurrent bookings. Requires a replica set (MongoDB Atlas is one).
 */
const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = { isDuplicateKeyError, isObjectId, escapeRegex, runInTransaction };
