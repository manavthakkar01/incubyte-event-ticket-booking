const eventService = require('../services/eventService');
const bookingService = require('../services/bookingService');
const { toEventDTO, toBookingDTO } = require('../utils/serializers');

const listUpcoming = async (req, res) => {
  const events = await eventService.listUpcomingEvents();
  res.status(200).json({ events: events.map((event) => toEventDTO(event)) });
};

const search = async (req, res) => {
  const events = await eventService.searchEvents(req.validatedQuery);
  res.status(200).json({ events: events.map((event) => toEventDTO(event)) });
};

const getById = async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  res.status(200).json({ event: toEventDTO(event) });
};

const create = async (req, res) => {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event: toEventDTO(event) });
};

const update = async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.status(200).json({ event: toEventDTO(event) });
};

const remove = async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.status(204).send();
};

const addSeats = async (req, res) => {
  const event = await eventService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ event: toEventDTO(event) });
};

const book = async (req, res) => {
  const booking = await bookingService.bookTickets({
    userId: req.user.id,
    eventId: req.params.id,
    tickets: req.body.tickets,
  });
  res.status(201).json({ booking: toBookingDTO(booking) });
};

module.exports = { listUpcoming, search, getById, create, update, remove, addSeats, book };
