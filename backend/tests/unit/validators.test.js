const { registerSchema } = require('../../src/validators/authValidators');
const { bookTicketsSchema } = require('../../src/validators/bookingValidators');
const {
  createEventSchema,
  updateEventSchema,
  searchEventsSchema,
} = require('../../src/validators/eventValidators');

const future = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('bookTicketsSchema', () => {
  it.each([1, 2, 500])('accepts %p tickets', (tickets) => {
    expect(bookTicketsSchema.safeParse({ tickets }).success).toBe(true);
  });

  it.each([
    [0, 'Ticket count must be at least 1'],
    [-1, 'Ticket count must be at least 1'],
    [1.5, 'Ticket count must be a whole number'],
    ['3', 'Ticket count must be a number'],
    [undefined, 'Ticket count is required'],
  ])('rejects %p with a clear message', (tickets, message) => {
    const result = bookTicketsSchema.safeParse({ tickets });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(message);
  });
});

describe('registerSchema', () => {
  it('trims the name and lower-cases the email', () => {
    const result = registerSchema.parse({
      name: '  Ravi  ',
      email: ' Ravi@Mail.COM ',
      password: 'abcdefg1',
    });
    expect(result).toEqual({ name: 'Ravi', email: 'ravi@mail.com', password: 'abcdefg1' });
  });

  it('drops unknown fields such as role', () => {
    const result = registerSchema.parse({
      name: 'Ravi',
      email: 'r@m.com',
      password: 'abcdefg1',
      role: 'ADMIN',
    });
    expect(result).not.toHaveProperty('role');
  });

  it('rejects passwords longer than bcrypt can use', () => {
    const result = registerSchema.safeParse({
      name: 'Ravi',
      email: 'r@m.com',
      password: `a1${'x'.repeat(80)}`,
    });
    expect(result.success).toBe(false);
  });
});

describe('createEventSchema', () => {
  const valid = () => ({
    code: 'abc-1',
    name: 'Valid Event',
    venue: 'Hall',
    category: 'sports',
    startsAt: future(),
    ticketPrice: 19.99,
    availableSeats: 10,
  });

  it('normalises code and category to upper case and parses the date', () => {
    const result = createEventSchema.parse(valid());
    expect(result.code).toBe('ABC-1');
    expect(result.category).toBe('SPORTS');
    expect(result.startsAt).toBeInstanceOf(Date);
  });

  it('accepts free events', () => {
    expect(createEventSchema.safeParse({ ...valid(), ticketPrice: 0 }).success).toBe(true);
  });

  it('rejects unknown fields', () => {
    expect(createEventSchema.safeParse({ ...valid(), id: 'x' }).success).toBe(false);
  });
});

describe('updateEventSchema', () => {
  it('accepts a partial update', () => {
    expect(updateEventSchema.safeParse({ venue: 'New Hall' }).success).toBe(true);
  });

  it('rejects an empty body', () => {
    expect(updateEventSchema.safeParse({}).success).toBe(false);
  });
});

describe('searchEventsSchema', () => {
  it('coerces price strings from the query string to numbers', () => {
    expect(searchEventsSchema.parse({ minPrice: '100', maxPrice: '200' })).toMatchObject({
      minPrice: 100,
      maxPrice: 200,
    });
  });

  it('treats a date-only "to" value as the end of that day', () => {
    const { to } = searchEventsSchema.parse({ to: '2030-01-31' });
    expect(to.toISOString()).toBe('2030-01-31T23:59:59.999Z');
  });

  it('rejects an inverted price range', () => {
    expect(searchEventsSchema.safeParse({ minPrice: '5', maxPrice: '1' }).success).toBe(false);
  });
});
