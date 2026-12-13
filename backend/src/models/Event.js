const mongoose = require('mongoose');
const { EVENT_CATEGORIES } = require('../utils/constants');
const { hasAtMostTwoDecimals } = require('../utils/money');

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z0-9-]{3,20}$/, 'Event code must be 3-20 letters, numbers or hyphens'],
    },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    venue: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    category: { type: String, required: true, enum: EVENT_CATEGORIES },
    date: { type: Date, required: true },
    // Rupees with at most 2 decimals. Totals are rounded to whole paise in the booking service.
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: hasAtMostTwoDecimals, message: 'Price can have at most 2 decimals' },
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Total seats must be a whole number' },
    },
    availableSeats: {
      type: Number,
      required: true,
      min: [0, 'Available seats cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Available seats must be a whole number' },
    },
  },
  { timestamps: true },
);

// Upcoming listings and date-range searches sort/filter by date.
eventSchema.index({ date: 1 });
// Category filter combined with the "upcoming" date condition.
eventSchema.index({ category: 1, date: 1 });
// Price-range filters.
eventSchema.index({ price: 1 });

module.exports = mongoose.model('Event', eventSchema);
