import { apiClient } from './apiClient';

export const getMyBookings = async () => (await apiClient.get('/bookings/me')).data.bookings;

export const cancelBooking = async (id) =>
  (await apiClient.post(`/bookings/${id}/cancel`)).data.booking;
