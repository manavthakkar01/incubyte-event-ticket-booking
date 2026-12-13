const { Event, Booking } = require('../models');
const AppError = require('../utils/AppError');
const { isObjectId, runInTransaction } = require('../utils/mongo');
const { multiplyMoney } = require('../utils/money');

const eventNotFound = () => AppError.notFound('EVENT_NOT_FOUND', 'Event not found');
const bookingNotFound = () => AppError.notFound('BOOKING_NOT_FOUND', 'Booking not found');

const eventAlreadyStarted = (action) =>
  AppError.conflict(
    'EVENT_ALREADY_STARTED',
    `This event has already started, so it can no longer be ${action}`,
  );

const notEnoughSeats = (availableSeats) =>
  availableSeats === 0
    ? AppError.conflict('SOLD_OUT', 'This event is sold out')
    : AppError.conflict(
        'INSUFFICIENT_SEATS',
        `Only ${availableSeats} seat(s) are available for this event`,
      );

/** Explains why the conditional seat update matched nothing. */
const reasonBookingFailed = (event, tickets, now) => {
  if (!event) return eventNotFound();
  if (event.date <= now) return eventAlreadyStarted('booked');
  if (event.availableSeats < tickets) return notEnoughSeats(event.availableSeats);
  return null;
};

const populateEvent = (booking, session) =>
  Booking.findById(booking._id).populate('event').session(session).lean();

/**
 * Books `tickets` seats for `userId`, all inside one transaction:
 *
 *   1. Read the event and reject it early with a clear reason (missing, started, not enough seats).
 *   2. Atomically decrement seats with a CONDITIONAL update:
 *        findOneAndUpdate({ _id, date > now, availableSeats >= tickets }, { $inc: -tickets })
 *      MongoDB applies a single-document update atomically, so the seat check and the
 *      decrement cannot be split by another request. If seats ran out in the meantime the
 *      filter matches nothing and the booking is rejected.
 *   3. Snapshot the price and insert the booking.
 *   4. Commit. Any error aborts the transaction, so a seat is never taken without a booking.
 *
 * When two transactions touch the same event at once, MongoDB reports a write conflict;
 * the driver retries the whole callback, which then re-reads the latest seat count.
 */
const bookTickets = ({ userId, eventId, tickets, now = new Date() }) => {
  if (!isObjectId(eventId)) return Promise.reject(eventNotFound());

  return runInTransaction(async (session) => {
    const event = await Event.findById(eventId).session(session).lean();
    const earlyRejection = reasonBookingFailed(event, tickets, now);
    if (earlyRejection) throw earlyRejection;

    const updated = await Event.findOneAndUpdate(
      { _id: eventId, date: { $gt: now }, availableSeats: { $gte: tickets } },
      { $inc: { availableSeats: -tickets } },
      { new: true, session },
    ).lean();

    if (!updated) {
      const latest = await Event.findById(eventId).session(session).lean();
      throw (
        reasonBookingFailed(latest, tickets, now) ??
        AppError.conflict('BOOKING_CONFLICT', 'Seats changed while booking. Please try again.')
      );
    }

    const ticketPriceAtBooking = updated.price;
    const [booking] = await Booking.create(
      [
        {
          user: userId,
          event: eventId,
          tickets,
          ticketPriceAtBooking,
          totalPrice: multiplyMoney(ticketPriceAtBooking, tickets),
          status: 'CONFIRMED',
          bookedAt: now,
        },
      ],
      { session },
    );

    return populateEvent(booking, session);
  });
};

const listBookingsForUser = (userId) =>
  Booking.find({ user: userId }).sort({ bookedAt: -1, _id: -1 }).populate('event').lean();

/**
 * Cancels a booking owned by `userId` and returns its tickets to the event, in one transaction.
 * The status change is conditional (only from CONFIRMED), so two simultaneous cancellations
 * cannot both succeed and the seats are restored exactly once.
 */
const cancelBooking = ({ userId, bookingId, now = new Date() }) => {
  if (!isObjectId(bookingId)) return Promise.reject(bookingNotFound());

  return runInTransaction(async (session) => {
    const booking = await Booking.findById(bookingId).session(session).lean();
    if (!booking) throw bookingNotFound();
    if (String(booking.user) !== String(userId)) {
      throw AppError.forbidden('NOT_BOOKING_OWNER', 'You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw AppError.conflict('BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled');
    }

    const event = await Event.findById(booking.event).session(session).lean();
    if (!event) throw eventNotFound();
    if (event.date <= now) throw eventAlreadyStarted('cancelled');

    // The original record is kept; only its status and cancellation time change.
    const cancelled = await Booking.findOneAndUpdate(
      { _id: bookingId, status: 'CONFIRMED' },
      { $set: { status: 'CANCELLED', cancelledAt: now } },
      { new: true, session },
    ).lean();
    if (!cancelled) {
      throw AppError.conflict('BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled');
    }

    await Event.updateOne(
      { _id: booking.event },
      { $inc: { availableSeats: booking.tickets } },
      { session },
    );

    return populateEvent(cancelled, session);
  });
};

module.exports = { bookTickets, listBookingsForUser, cancelBooking };
