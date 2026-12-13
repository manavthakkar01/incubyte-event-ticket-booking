const { z } = require('zod');
const {
  EVENT_CATEGORIES,
  MAX_SEATS,
  MAX_TICKET_PRICE,
  hasAtMostTwoDecimals,
  trimmedString,
  wholeNumber,
  isoDate,
  queryDate,
  queryPrice,
} = require('./common');

const code = z
  .string({
    required_error: 'Event code is required',
    invalid_type_error: 'Event code must be text',
  })
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9-]{3,20}$/,
    'Event code must be 3-20 characters using letters, numbers or hyphens',
  );

const category = z
  .string({ required_error: 'Category is required', invalid_type_error: 'Category must be text' })
  .trim()
  .toUpperCase()
  .refine((value) => EVENT_CATEGORIES.includes(value), {
    message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  });

const startsAt = isoDate('Event date').refine(
  (date) => date > new Date(),
  'Event date must be in the future',
);

const ticketPrice = z
  .number({
    required_error: 'Ticket price is required',
    invalid_type_error: 'Ticket price must be a number',
  })
  .min(0, 'Ticket price cannot be negative')
  .max(MAX_TICKET_PRICE, `Ticket price must be at most ${MAX_TICKET_PRICE}`)
  .refine(hasAtMostTwoDecimals, 'Ticket price can have at most 2 decimal places');

const eventFields = {
  code,
  name: trimmedString('Name', 3, 120),
  venue: trimmedString('Venue', 2, 120),
  category,
  startsAt,
  ticketPrice,
};

const createEventSchema = z
  .object({
    ...eventFields,
    availableSeats: wholeNumber('Available seats', 0, MAX_SEATS),
  })
  .strict();

// Seats are intentionally not editable here: they only change through
// bookings, cancellations and the dedicated add-seats endpoint.
const updateEventSchema = z
  .object(eventFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

const addSeatsSchema = z.object({
  seats: wholeNumber('Seats', 1, MAX_SEATS),
});

const searchEventsSchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    name: z.string().trim().max(100).optional(),
    venue: z.string().trim().max(100).optional(),
    category: category.optional(),
    from: queryDate('From date').optional(),
    to: queryDate('To date', { endOfDay: true }).optional(),
    minPrice: queryPrice('Minimum price').optional(),
    maxPrice: queryPrice('Maximum price').optional(),
  })
  .refine((f) => f.minPrice === undefined || f.maxPrice === undefined || f.minPrice <= f.maxPrice, {
    message: 'Minimum price cannot be greater than maximum price',
    path: ['minPrice'],
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: 'From date cannot be after to date',
    path: ['from'],
  });

module.exports = { createEventSchema, updateEventSchema, addSeatsSchema, searchEventsSchema };
