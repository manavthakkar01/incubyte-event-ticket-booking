const { Event, Booking } = require('../models');
const AppError = require('../utils/AppError');
const { isDuplicateKeyError, isObjectId, escapeRegex } = require('../utils/mongo');

const eventNotFound = () => AppError.notFound('EVENT_NOT_FOUND', 'Event not found');

const duplicateCode = (code) =>
  AppError.conflict('DUPLICATE_EVENT_CODE', `An event with code "${code}" already exists`);

/**
 * The API speaks in `code / startsAt / ticketPrice` (unchanged contract);
 * the collection stores `eventCode / date / price`. This is the only place that maps between them.
 */
const toEventFields = ({ code, name, venue, category, startsAt, ticketPrice }) => {
  const fields = { eventCode: code, name, venue, category, date: startsAt, price: ticketPrice };
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
};

const withDuplicateCodeCheck = async (operation, code) => {
  try {
    return await operation();
  } catch (error) {
    if (isDuplicateKeyError(error, 'eventCode')) throw duplicateCode(code);
    throw error;
  }
};

const listUpcomingEvents = (now = new Date()) =>
  Event.find({ date: { $gt: now } })
    .sort({ date: 1 })
    .lean();

const getEventById = async (id) => {
  const event = isObjectId(id) ? await Event.findById(id).lean() : null;
  if (!event) throw eventNotFound();
  return event;
};

const containsInsensitive = (text) => ({ $regex: escapeRegex(text), $options: 'i' });

/**
 * Builds a MongoDB filter from validated search parameters. Only upcoming events are returned.
 * User text is regex-escaped and every value has already been type-checked by zod,
 * so no operator (e.g. `$where`) can be injected through the query string.
 */
const buildSearchFilter = (filters, now = new Date()) => {
  const { q, name, venue, category, from, to, minPrice, maxPrice } = filters;

  const date = { $gt: now };
  if (from) date.$gte = from;
  if (to) date.$lte = to;

  const filter = { date };
  const nameQuery = name || q;
  if (nameQuery) filter.name = containsInsensitive(nameQuery);
  if (venue) filter.venue = containsInsensitive(venue);
  if (category) filter.category = category;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }
  return filter;
};

const searchEvents = (filters, now = new Date()) =>
  Event.find(buildSearchFilter(filters, now)).sort({ date: 1 }).lean();

const createEvent = (data) =>
  withDuplicateCodeCheck(async () => {
    const event = await Event.create({
      ...toEventFields(data),
      totalSeats: data.availableSeats,
      availableSeats: data.availableSeats,
    });
    return event.toObject();
  }, data.code);

const updateEvent = async (id, data) => {
  if (!isObjectId(id)) throw eventNotFound();
  const event = await withDuplicateCodeCheck(
    () =>
      Event.findByIdAndUpdate(
        id,
        { $set: toEventFields(data) },
        { new: true, runValidators: true },
      ).lean(),
    data.code,
  );
  if (!event) throw eventNotFound();
  return event;
};

/**
 * Events with booking history cannot be deleted: bookings are financial records
 * and must be preserved.
 */
const deleteEvent = async (id) => {
  await getEventById(id);
  if (await Booking.exists({ event: id })) {
    throw AppError.conflict(
      'EVENT_HAS_BOOKINGS',
      'This event has bookings and cannot be deleted. Bookings must be preserved.',
    );
  }
  await Event.deleteOne({ _id: id });
};

/** A single atomic $inc, so it is safe to run while bookings are happening. */
const addSeats = async (id, seats) => {
  if (!isObjectId(id)) throw eventNotFound();
  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { availableSeats: seats, totalSeats: seats } },
    { new: true },
  ).lean();
  if (!event) throw eventNotFound();
  return event;
};

module.exports = {
  listUpcomingEvents,
  getEventById,
  buildSearchFilter,
  searchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addSeats,
};
