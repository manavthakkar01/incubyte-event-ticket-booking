import { apiClient } from './apiClient';

/** Drops empty filter values so they are not sent as `?venue=`. */
const cleanParams = (filters = {}) =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  );

export const listUpcomingEvents = async () => (await apiClient.get('/events')).data.events;

export const searchEvents = async (filters) =>
  (await apiClient.get('/events/search', { params: cleanParams(filters) })).data.events;

export const getEvent = async (id) => (await apiClient.get(`/events/${id}`)).data.event;

export const createEvent = async (payload) => (await apiClient.post('/events', payload)).data.event;

export const updateEvent = async (id, payload) =>
  (await apiClient.put(`/events/${id}`, payload)).data.event;

export const deleteEvent = async (id) => {
  await apiClient.delete(`/events/${id}`);
};

export const addSeats = async (id, seats) =>
  (await apiClient.post(`/events/${id}/add-seats`, { seats })).data.event;

export const bookTickets = async (id, tickets) =>
  (await apiClient.post(`/events/${id}/book`, { tickets })).data.booking;
