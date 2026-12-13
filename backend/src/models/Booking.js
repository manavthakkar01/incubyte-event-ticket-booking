const mongoose = require('mongoose');
const { BOOKING_STATUSES } = require('../utils/constants');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: {
      type: Number,
      required: true,
      min: [1, 'A booking needs at least 1 ticket'],
      validate: { validator: Number.isInteger, message: 'Tickets must be a whole number' },
    },
    // Snapshot of the event price when the booking was made. Never recalculated.
    ticketPriceAtBooking: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: BOOKING_STATUSES, default: 'CONFIRMED', required: true },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// "My bookings", newest first.
bookingSchema.index({ user: 1, bookedAt: -1 });
// Admin statistics and the "event has bookings" check.
bookingSchema.index({ event: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
