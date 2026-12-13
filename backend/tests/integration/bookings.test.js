const request = require('supertest');
const createApp = require('../../src/app');
const { useTestDatabase, Event, Booking } = require('../helpers/db');
const {
  createUserWithToken,
  createEvent,
  daysFromNow,
  UNKNOWN_ID,
} = require('../helpers/factories');

const app = createApp();

let alice;
let bob;

useTestDatabase();

beforeEach(async () => {
  alice = await createUserWithToken();
  bob = await createUserWithToken();
});

const book = (eventId, tickets, auth = alice.auth) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send({ tickets });

const cancel = (bookingId, auth = alice.auth) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

const seatsOf = async (eventId) => (await Event.findById(eventId)).availableSeats;

describe('POST /api/events/:id/book', () => {
  it('books tickets and returns a confirmed booking with the correct total', async () => {
    const event = await createEvent({ ticketPrice: 499.5, availableSeats: 10 });

    const res = await book(event.id, 3);

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      tickets: 3,
      unitPrice: 499.5,
      totalPrice: 1498.5,
      status: 'CONFIRMED',
      cancelledAt: null,
      canCancel: true,
      event: { id: event.id },
    });
    expect(new Date(res.body.booking.bookedAt).getTime()).not.toBeNaN();
  });

  it('decreases the available seats by the number of tickets', async () => {
    const event = await createEvent({ availableSeats: 10 });

    await book(event.id, 4);

    expect(await seatsOf(event.id)).toBe(6);
  });

  it('persists the booking with user, event, tickets, total, timestamp and status', async () => {
    const event = await createEvent({ ticketPrice: 200, availableSeats: 10 });

    const res = await book(event.id, 2);

    const stored = await Booking.findById(res.body.booking.id);
    expect(String(stored.user)).toBe(alice.user.id);
    expect(String(stored.event)).toBe(event.id);
    expect(stored.toObject()).toMatchObject({
      tickets: 2,
      ticketPriceAtBooking: 200,
      totalPrice: 400,
      status: 'CONFIRMED',
    });
    expect(stored.bookedAt).toBeInstanceOf(Date);
  });

  it('keeps the price snapshot when the event price changes later', async () => {
    const event = await createEvent({ ticketPrice: 100, availableSeats: 10 });
    const res = await book(event.id, 2);

    await Event.updateOne({ _id: event._id }, { price: 999 });

    const mine = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);
    expect(mine.body.bookings[0]).toMatchObject({
      id: res.body.booking.id,
      unitPrice: 100,
      totalPrice: 200,
    });
  });

  it('allows booking exactly all remaining seats', async () => {
    const event = await createEvent({ availableSeats: 5 });

    const res = await book(event.id, 5);

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['zero', 0],
    ['negative', -2],
    ['decimal', 1.5],
    ['a numeric string', '2'],
    ['text', 'two'],
    ['null', null],
    ['missing', undefined],
  ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, tickets) => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await book(event.id, tickets);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('tickets');
    expect(await seatsOf(event.id)).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects more tickets than available with 409 and leaves seats unchanged', async () => {
    const event = await createEvent({ availableSeats: 3 });

    const res = await book(event.id, 4);

    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'INSUFFICIENT_SEATS',
      message: 'Only 3 seat(s) are available for this event',
    });
    expect(await seatsOf(event.id)).toBe(3);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent({ availableSeats: 0 });

    const res = await book(event.id, 1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SOLD_OUT');
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), availableSeats: 10 });

    const res = await book(event.id, 1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book(UNKNOWN_ID, 1);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(10);
  });

  describe('transaction rollback', () => {
    afterEach(() => jest.restoreAllMocks());

    it('restores the seats if saving the booking fails after they were decremented', async () => {
      const event = await createEvent({ availableSeats: 10 });
      // Only the insert is made to fail; the real MongoDB transaction must undo the seat decrement.
      jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('simulated insert failure'));

      const res = await book(event.id, 3);

      expect(res.status).toBe(500);
      expect(await seatsOf(event.id)).toBe(10);
      expect(await Booking.countDocuments()).toBe(0);
    });
  });

  describe('concurrency', () => {
    it('lets only one of two simultaneous requests take the last seat', async () => {
      const event = await createEvent({ availableSeats: 1 });

      const results = await Promise.all([
        book(event.id, 1, alice.auth),
        book(event.id, 1, bob.auth),
      ]);

      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([201, 409]);
      expect(await seatsOf(event.id)).toBe(0);
      expect(await Booking.countDocuments()).toBe(1);
    });

    it('never oversells under a burst of parallel requests', async () => {
      const event = await createEvent({ availableSeats: 5 });
      const buyers = await Promise.all(Array.from({ length: 4 }, () => createUserWithToken()));
      const auths = [alice.auth, bob.auth, ...buyers.map((b) => b.auth)];

      // 6 buyers x 2 requests x 1 ticket = 12 requests for 5 seats
      const results = await Promise.all(
        auths.flatMap((auth) => [book(event.id, 1, auth), book(event.id, 1, auth)]),
      );

      const succeeded = results.filter((r) => r.status === 201).length;
      expect(succeeded).toBe(5);
      expect(results.filter((r) => r.status === 409)).toHaveLength(7);
      expect(await seatsOf(event.id)).toBe(0);
      const [sold] = await Booking.aggregate([
        { $group: { _id: null, tickets: { $sum: '$tickets' } } },
      ]);
      expect(sold.tickets).toBe(5);
    });
  });
});

describe('GET /api/bookings/me', () => {
  it("lists only the logged-in user's bookings, newest first, with event details", async () => {
    const first = await createEvent({ code: 'FIRST', availableSeats: 10 });
    const second = await createEvent({ code: 'SECOND', availableSeats: 10 });
    await book(first.id, 1);
    await book(second.id, 2);
    await book(first.id, 3, bob.auth);

    const res = await request(app).get('/api/bookings/me').set('Authorization', alice.auth);

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b) => [b.event.code, b.tickets])).toEqual([
      ['SECOND', 2],
      ['FIRST', 1],
    ]);
  });

  it('returns an empty list for a user without bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set('Authorization', bob.auth);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking, keeps the record and restores the seats', async () => {
    const event = await createEvent({ availableSeats: 10 });
    const { body } = await book(event.id, 4);
    expect(await seatsOf(event.id)).toBe(6);

    const res = await cancel(body.booking.id);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({
      id: body.booking.id,
      status: 'CANCELLED',
      tickets: 4,
      canCancel: false,
    });
    expect(res.body.booking.cancelledAt).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(10);
    const stored = await Booking.findById(body.booking.id);
    expect(stored.status).toBe('CANCELLED');
    expect(stored.totalPrice).toBe(body.booking.totalPrice);
  });

  it("forbids cancelling someone else's booking", async () => {
    const event = await createEvent({ availableSeats: 10 });
    const { body } = await book(event.id, 2);

    const res = await cancel(body.booking.id, bob.auth);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_BOOKING_OWNER');
    expect(await seatsOf(event.id)).toBe(8);
    const stored = await Booking.findById(body.booking.id);
    expect(stored.status).toBe('CONFIRMED');
  });

  it('rejects cancelling the same booking twice and restores seats only once', async () => {
    const event = await createEvent({ availableSeats: 10 });
    const { body } = await book(event.id, 3);
    await cancel(body.booking.id);

    const res = await cancel(body.booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('restores seats only once when two cancellations race', async () => {
    const event = await createEvent({ availableSeats: 10 });
    const { body } = await book(event.id, 3);

    const results = await Promise.all([cancel(body.booking.id), cancel(body.booking.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects cancellation once the event has started', async () => {
    const event = await createEvent({ availableSeats: 10 });
    const { body } = await book(event.id, 2);
    await Event.updateOne({ _id: event._id }, { date: daysFromNow(-0.01) });

    const res = await cancel(body.booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await cancel(UNKNOWN_ID);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/bookings/anything/cancel');

    expect(res.status).toBe(401);
  });
});
