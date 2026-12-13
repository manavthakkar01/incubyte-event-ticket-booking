const request = require('supertest');
const createApp = require('../../src/app');
const { useTestDatabase, Event, Booking } = require('../helpers/db');
const {
  createUserWithToken,
  createUser,
  createEvent,
  eventPayload,
  daysFromNow,
  UNKNOWN_ID,
} = require('../helpers/factories');

const app = createApp();

let admin;
let user;

useTestDatabase();

beforeEach(async () => {
  admin = await createUserWithToken({ role: 'ADMIN' });
  user = await createUserWithToken({ role: 'USER' });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first, without requiring login', async () => {
    await createEvent({ code: 'LATER', startsAt: daysFromNow(20) });
    await createEvent({ code: 'SOONER', startsAt: daysFromNow(2) });
    await createEvent({ code: 'PAST', startsAt: daysFromNow(-1) });

    const res = await request(app).get('/api/events');

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.code)).toEqual(['SOONER', 'LATER']);
  });

  it('returns each event with all required fields', async () => {
    await createEvent({ code: 'FULL', ticketPrice: 499.99, availableSeats: 0 });

    const res = await request(app).get('/api/events');

    expect(res.body.events[0]).toEqual({
      id: expect.any(String),
      code: 'FULL',
      name: expect.any(String),
      venue: expect.any(String),
      category: 'CONCERT',
      startsAt: expect.any(String),
      ticketPrice: 499.99,
      availableSeats: 0,
      totalSeats: 0,
      hasStarted: false,
      isSoldOut: true,
    });
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event', async () => {
    const event = await createEvent({ code: 'ONE' });

    const res = await request(app).get(`/api/events/${event.id}`);

    expect(res.status).toBe(200);
    expect(res.body.event.code).toBe('ONE');
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).get(`/api/events/${UNKNOWN_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 404 (not 500) for a malformed id', async () => {
    const res = await request(app).get('/api/events/not-an-object-id');

    expect(res.status).toBe(404);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const payload = eventPayload({
      code: 'conf-2027',
      category: 'conference',
      ticketPrice: 1299.5,
    });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      code: 'CONF-2027',
      category: 'CONFERENCE',
      ticketPrice: 1299.5,
      availableSeats: 100,
    });
    expect(await Event.countDocuments()).toBe(1);
  });

  it('forbids a normal user with 403', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', user.auth)
      .send(eventPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(await Event.countDocuments()).toBe(0);
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/events').send(eventPayload());

    expect(res.status).toBe(401);
  });

  it('rejects a duplicate event code (case-insensitive) with 409', async () => {
    await createEvent({ code: 'DUP-1' });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ code: 'dup-1' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(res.body.error.message).toContain('DUP-1');
    expect(await Event.countDocuments()).toBe(1);
  });

  it.each([
    ['a past date', { startsAt: daysFromNow(-1).toISOString() }, 'startsAt'],
    ['an invalid date', { startsAt: 'next friday' }, 'startsAt'],
    ['a negative price', { ticketPrice: -1 }, 'ticketPrice'],
    ['a price with 3 decimals', { ticketPrice: 10.555 }, 'ticketPrice'],
    ['negative seats', { availableSeats: -5 }, 'availableSeats'],
    ['fractional seats', { availableSeats: 2.5 }, 'availableSeats'],
    ['an unknown category', { category: 'KARAOKE' }, 'category'],
    ['an invalid code', { code: 'bad code!' }, 'code'],
    ['a missing venue', { venue: undefined }, 'venue'],
  ])('rejects %s with 400', async (_label, override, field) => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload(override));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details', async () => {
    const event = await createEvent({ code: 'OLD', name: 'Old Name' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ name: 'New Name', ticketPrice: 750 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ code: 'OLD', name: 'New Name', ticketPrice: 750 });
  });

  it('rejects changing the code to one that already exists', async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent({ code: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    const unchanged = await Event.findById(event.id);
    expect(unchanged.eventCode).toBe('MINE');
  });

  it('does not allow seats to be overwritten through update', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ availableSeats: 9999 });

    expect(res.status).toBe(400);
  });

  it('rejects an empty update', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({});

    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .put(`/api/events/${UNKNOWN_ID}`)
      .set('Authorization', admin.auth)
      .send({ name: 'Whatever' });

    expect(res.status).toBe(404);
  });

  it('forbids a normal user', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', user.auth)
      .send({ name: 'Hacked' });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event without bookings', async () => {
    const event = await createEvent();

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', admin.auth);

    expect(res.status).toBe(204);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('refuses to delete an event that has bookings, preserving booking records', async () => {
    const event = await createEvent();
    const customer = await createUser();
    await Booking.create({
      user: customer._id,
      event: event._id,
      tickets: 1,
      ticketPriceAtBooking: 500,
      totalPrice: 500,
    });

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', admin.auth);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await Booking.countDocuments()).toBe(1);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .delete(`/api/events/${UNKNOWN_ID}`)
      .set('Authorization', admin.auth);

    expect(res.status).toBe(404);
  });

  it('forbids a normal user', async () => {
    const event = await createEvent();

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', user.auth);

    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('increases the available seats', async () => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.availableSeats).toBe(60);
  });

  it.each([[0], [-3], [1.5], ['10'], [undefined]])('rejects seats = %p', async (seats) => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats });

    expect(res.status).toBe(400);
    const unchanged = await Event.findById(event.id);
    expect(unchanged.availableSeats).toBe(10);
  });

  it('forbids a normal user', async () => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', user.auth)
      .send({ seats: 5 });

    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post(`/api/events/${UNKNOWN_ID}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats: 5 });

    expect(res.status).toBe(404);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent({
      code: 'ROCK',
      name: 'Rock Night',
      venue: 'Arena Mumbai',
      category: 'CONCERT',
      ticketPrice: 1500,
      startsAt: daysFromNow(5),
    });
    await createEvent({
      code: 'JSCONF',
      name: 'JS Conf',
      venue: 'Expo Centre Pune',
      category: 'CONFERENCE',
      ticketPrice: 3000,
      startsAt: daysFromNow(15),
    });
    await createEvent({
      code: 'CRICKET',
      name: 'Cricket Final',
      venue: 'Arena Ahmedabad',
      category: 'SPORTS',
      ticketPrice: 800,
      startsAt: daysFromNow(25),
    });
    await createEvent({
      code: 'OLD-ROCK',
      name: 'Rock Classics',
      venue: 'Arena Mumbai',
      category: 'CONCERT',
      ticketPrice: 900,
      startsAt: daysFromNow(-3),
    });
  });

  const codes = (res) => res.body.events.map((e) => e.code);

  it('searches by partial, case-insensitive name', async () => {
    const res = await request(app).get('/api/events/search').query({ q: 'rOcK' });

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['ROCK']);
  });

  it('searches by venue', async () => {
    const res = await request(app).get('/api/events/search').query({ venue: 'arena' });

    expect(codes(res)).toEqual(['ROCK', 'CRICKET']);
  });

  it('filters by category', async () => {
    const res = await request(app).get('/api/events/search').query({ category: 'conference' });

    expect(codes(res)).toEqual(['JSCONF']);
  });

  it('filters by date range (inclusive end date)', async () => {
    const from = daysFromNow(10).toISOString();
    const to = daysFromNow(30).toISOString().slice(0, 10);

    const res = await request(app).get('/api/events/search').query({ from, to });

    expect(codes(res)).toEqual(['JSCONF', 'CRICKET']);
  });

  it('filters by price range', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 800, maxPrice: 1500 });

    expect(codes(res)).toEqual(['ROCK', 'CRICKET']);
  });

  it('combines filters', async () => {
    const res = await request(app)
      .get('/api/events/search')
      .query({ venue: 'arena', category: 'SPORTS', maxPrice: 1000 });

    expect(codes(res)).toEqual(['CRICKET']);
  });

  it('never returns past events', async () => {
    const res = await request(app).get('/api/events/search').query({ q: 'rock classics' });

    expect(codes(res)).toEqual([]);
  });

  it('returns all upcoming events when no filters are given', async () => {
    const res = await request(app).get('/api/events/search');

    expect(codes(res)).toEqual(['ROCK', 'JSCONF', 'CRICKET']);
  });

  it.each([
    [{ minPrice: 2000, maxPrice: 100 }],
    [{ minPrice: 'cheap' }],
    [{ from: 'not-a-date' }],
    [{ from: daysFromNow(20).toISOString(), to: daysFromNow(10).toISOString() }],
    [{ category: 'KARAOKE' }],
  ])('rejects invalid filters %p with 400', async (query) => {
    const res = await request(app).get('/api/events/search').query(query);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
