const { toEventDTO, toBookingDTO, toUserDTO } = require('../../src/utils/serializers');
const { toMoney, multiplyMoney } = require('../../src/utils/money');
const { isObjectId, isDuplicateKeyError } = require('../../src/utils/mongo');

const NOW = new Date('2030-06-01T12:00:00.000Z');

const event = (overrides = {}) => ({
  _id: 'e1',
  eventCode: 'E1',
  name: 'Event',
  venue: 'Venue',
  category: 'CONCERT',
  date: new Date('2030-06-10T12:00:00.000Z'),
  price: 1499.9,
  totalSeats: 10,
  availableSeats: 5,
  ...overrides,
});

describe('money helpers', () => {
  it('rounds to whole paise', () => {
    expect(toMoney(1499.899999)).toBe(1499.9);
    expect(toMoney(0.1 + 0.2)).toBe(0.3);
  });

  it('multiplies price by quantity without floating-point drift', () => {
    expect(multiplyMoney(0.1, 3)).toBe(0.3);
    expect(multiplyMoney(499.99, 3)).toBe(1499.97);
  });
});

describe('toUserDTO', () => {
  it('exposes only public fields', () => {
    const dto = toUserDTO({
      _id: 'u1',
      name: 'A',
      email: 'a@b.co',
      role: 'USER',
      password: 'hash',
    });
    expect(dto).toEqual({ id: 'u1', name: 'A', email: 'a@b.co', role: 'USER' });
  });
});

describe('toEventDTO', () => {
  it('maps database fields to the API contract', () => {
    expect(toEventDTO(event(), NOW)).toEqual({
      id: 'e1',
      code: 'E1',
      name: 'Event',
      venue: 'Venue',
      category: 'CONCERT',
      startsAt: '2030-06-10T12:00:00.000Z',
      ticketPrice: 1499.9,
      availableSeats: 5,
      totalSeats: 10,
      hasStarted: false,
      isSoldOut: false,
    });
  });

  it('flags sold-out and started events', () => {
    expect(toEventDTO(event({ availableSeats: 0 }), NOW).isSoldOut).toBe(true);
    expect(toEventDTO(event({ date: new Date('2030-05-01T00:00:00Z') }), NOW).hasStarted).toBe(
      true,
    );
  });
});

describe('toBookingDTO', () => {
  const booking = (overrides = {}) => ({
    _id: 'b1',
    tickets: 2,
    ticketPriceAtBooking: 1499.9,
    totalPrice: 2999.8,
    status: 'CONFIRMED',
    bookedAt: new Date('2030-05-30T10:00:00Z'),
    cancelledAt: null,
    event: event(),
    ...overrides,
  });

  it('exposes the price snapshot as unitPrice', () => {
    expect(toBookingDTO(booking(), NOW)).toMatchObject({ unitPrice: 1499.9, totalPrice: 2999.8 });
  });

  it('allows cancelling a confirmed booking for a future event', () => {
    expect(toBookingDTO(booking(), NOW).canCancel).toBe(true);
  });

  it('does not allow cancelling a cancelled booking', () => {
    expect(toBookingDTO(booking({ status: 'CANCELLED' }), NOW).canCancel).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    const started = booking({ event: event({ date: new Date('2030-05-31T00:00:00Z') }) });
    expect(toBookingDTO(started, NOW).canCancel).toBe(false);
  });
});

describe('mongo helpers', () => {
  it.each([
    ['507f1f77bcf86cd799439011', true],
    ['not-an-id', false],
    ['00000000-0000-0000-0000-000000000000', false],
    ['123456789012', false],
  ])('isObjectId(%p) is %p', (value, expected) => {
    expect(isObjectId(value)).toBe(expected);
  });

  it('recognises duplicate-key errors per field', () => {
    const error = { code: 11000, keyPattern: { eventCode: 1 } };
    expect(isDuplicateKeyError(error, 'eventCode')).toBe(true);
    expect(isDuplicateKeyError(error, 'email')).toBe(false);
    expect(isDuplicateKeyError({ code: 121 })).toBe(false);
  });
});
