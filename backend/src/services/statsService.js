const { Event, Booking } = require('../models');
const { toEventDTO } = require('../utils/serializers');
const { toMoney } = require('../utils/money');

/** Per-event and overall sales figures for the admin dashboard (confirmed bookings only). */
const getAdminStats = async (now = new Date()) => {
  const [events, sales] = await Promise.all([
    Event.find().sort({ date: 1 }).lean(),
    Booking.aggregate([
      { $match: { status: 'CONFIRMED' } },
      {
        $group: {
          _id: '$event',
          ticketsSold: { $sum: '$tickets' },
          revenue: { $sum: '$totalPrice' },
          confirmedBookings: { $sum: 1 },
        },
      },
    ]),
  ]);

  const salesByEvent = new Map(sales.map((row) => [String(row._id), row]));

  const eventStats = events.map((event) => {
    const row = salesByEvent.get(String(event._id));
    return {
      ...toEventDTO(event, now),
      ticketsSold: row?.ticketsSold ?? 0,
      confirmedBookings: row?.confirmedBookings ?? 0,
      revenue: row ? toMoney(row.revenue) : 0,
    };
  });

  const totals = eventStats.reduce(
    (acc, event) => ({
      events: acc.events + 1,
      upcomingEvents: acc.upcomingEvents + (event.hasStarted ? 0 : 1),
      seatsAvailable: acc.seatsAvailable + event.availableSeats,
      ticketsSold: acc.ticketsSold + event.ticketsSold,
      confirmedBookings: acc.confirmedBookings + event.confirmedBookings,
      revenue: toMoney(acc.revenue + event.revenue),
    }),
    {
      events: 0,
      upcomingEvents: 0,
      seatsAvailable: 0,
      ticketsSold: 0,
      confirmedBookings: 0,
      revenue: 0,
    },
  );

  return { totals, events: eventStats };
};

module.exports = { getAdminStats };
