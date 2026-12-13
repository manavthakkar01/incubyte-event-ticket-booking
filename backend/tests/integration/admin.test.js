const request = require('supertest');
const createApp = require('../../src/app');
const { useTestDatabase } = require('../helpers/db');
const { createUserWithToken, createEvent } = require('../helpers/factories');

const app = createApp();

useTestDatabase();

describe('GET /api/admin/stats', () => {
  it('reports seats, tickets sold and revenue from confirmed bookings only', async () => {
    const admin = await createUserWithToken({ role: 'ADMIN' });
    const customer = await createUserWithToken();
    const event = await createEvent({ code: 'STATS', ticketPrice: 250, availableSeats: 10 });

    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', customer.auth)
      .send({ tickets: 2 });
    const second = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', customer.auth)
      .send({ tickets: 3 });
    await request(app)
      .post(`/api/bookings/${second.body.booking.id}/cancel`)
      .set('Authorization', customer.auth);

    const res = await request(app).get('/api/admin/stats').set('Authorization', admin.auth);

    expect(res.status).toBe(200);
    expect(res.body.totals).toEqual({
      events: 1,
      upcomingEvents: 1,
      seatsAvailable: 8,
      ticketsSold: 2,
      confirmedBookings: 1,
      revenue: 500,
    });
    expect(res.body.events[0]).toMatchObject({ code: 'STATS', ticketsSold: 2, revenue: 500 });
  });

  it('is forbidden for normal users', async () => {
    const customer = await createUserWithToken();

    const res = await request(app).get('/api/admin/stats').set('Authorization', customer.auth);

    expect(res.status).toBe(403);
  });
});
