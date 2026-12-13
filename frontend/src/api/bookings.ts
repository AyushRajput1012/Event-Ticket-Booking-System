import { apiClient } from '../lib/apiClient';
import type { Booking } from '../types';

export async function bookTickets(eventId: string, tickets: number): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/events/${eventId}/book`, { tickets });
  return data;
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const { data } = await apiClient.get<Booking[]>('/bookings/me');
  return data;
}

export async function cancelBooking(id: string): Promise<Booking> {
  const { data } = await apiClient.post<Booking>(`/bookings/${id}/cancel`);
  return data;
}
