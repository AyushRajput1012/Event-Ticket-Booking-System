import { apiClient } from '../lib/apiClient';
import { fromDateTimeLocal } from '../lib/format';
import type { EventFilters, EventInput, EventItem, EventUpdateInput } from '../types';

/** Turns UI filters into query params for GET /events/search (unset filters are omitted). */
export function toSearchParams(filters: EventFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.name.trim()) params.name = filters.name.trim();
  if (filters.venue.trim()) params.venue = filters.venue.trim();
  if (filters.category) params.category = filters.category;
  // Date inputs give "YYYY-MM-DD"; cover the whole day in the user's time zone.
  if (filters.from) params.from = fromDateTimeLocal(`${filters.from}T00:00`);
  if (filters.to) params.to = fromDateTimeLocal(`${filters.to}T23:59`);
  if (filters.minPrice) params.minPrice = filters.minPrice;
  if (filters.maxPrice) params.maxPrice = filters.maxPrice;
  return params;
}

export async function fetchUpcomingEvents(): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/events');
  return data;
}

export async function searchEvents(filters: EventFilters): Promise<EventItem[]> {
  const { data } = await apiClient.get<EventItem[]>('/events/search', { params: toSearchParams(filters) });
  return data;
}

export async function createEvent(input: EventInput): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>('/events', input);
  return data;
}

export async function updateEvent(id: string, input: EventUpdateInput): Promise<EventItem> {
  const { data } = await apiClient.put<EventItem>(`/events/${id}`, input);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function addSeats(id: string, seats: number): Promise<EventItem> {
  const { data } = await apiClient.post<EventItem>(`/events/${id}/add-seats`, { seats });
  return data;
}
