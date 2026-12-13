/**
 * Map Mongoose documents to the shapes the API exposes. The API contract
 * (field names like `code`, `startsAt`, `ticketPrice`, `unitPrice`) is unchanged
 * from earlier versions, so the frontend does not depend on database field names.
 */

const { toMoney } = require('./money');

const toUserDTO = (user) => ({
  id: String(user._id ?? user.id),
  name: user.name,
  email: user.email,
  role: user.role,
});

const toEventDTO = (event, now = new Date()) => ({
  id: String(event._id),
  code: event.eventCode,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: new Date(event.date).toISOString(),
  ticketPrice: toMoney(event.price),
  availableSeats: event.availableSeats,
  totalSeats: event.totalSeats,
  hasStarted: new Date(event.date) <= now,
  isSoldOut: event.availableSeats === 0,
});

/** `booking.event` must be populated (an event document, not just an id). */
const toBookingDTO = (booking, now = new Date()) => ({
  id: String(booking._id),
  tickets: booking.tickets,
  unitPrice: toMoney(booking.ticketPriceAtBooking),
  totalPrice: toMoney(booking.totalPrice),
  status: booking.status,
  bookedAt: new Date(booking.bookedAt).toISOString(),
  cancelledAt: booking.cancelledAt ? new Date(booking.cancelledAt).toISOString() : null,
  canCancel: booking.status === 'CONFIRMED' && new Date(booking.event.date) > now,
  event: toEventDTO(booking.event, now),
});

module.exports = { toUserDTO, toEventDTO, toBookingDTO };
