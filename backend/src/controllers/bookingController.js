const bookingService = require('../services/bookingService');
const { toBookingDTO } = require('../utils/serializers');

const listMine = async (req, res) => {
  const bookings = await bookingService.listBookingsForUser(req.user.id);
  res.status(200).json({ bookings: bookings.map((booking) => toBookingDTO(booking)) });
};

const cancel = async (req, res) => {
  const booking = await bookingService.cancelBooking({
    userId: req.user.id,
    bookingId: req.params.id,
  });
  res.status(200).json({ booking: toBookingDTO(booking) });
};

module.exports = { listMine, cancel };
