const { z } = require('zod');

// The upper bound (seats actually available) depends on the database and is
// enforced atomically in the booking service, not here.
const bookTicketsSchema = z.object({
  tickets: z
    .number({
      required_error: 'Ticket count is required',
      invalid_type_error: 'Ticket count must be a number',
    })
    .int('Ticket count must be a whole number')
    .min(1, 'Ticket count must be at least 1'),
});

module.exports = { bookTicketsSchema };
