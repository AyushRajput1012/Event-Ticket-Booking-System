import type { AuthUser, Booking, EventItem } from '../types';

const DAY = 24 * 60 * 60 * 1000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

let counter = 0;

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  counter += 1;
  return {
    id: `event-${counter}`,
    code: `EVT-${counter}`,
    name: `Event ${counter}`,
    venue: 'Jio World Centre, Mumbai',
    category: 'CONCERT',
    dateTime: inDays(10),
    ticketPrice: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  counter += 1;
  const event = overrides.event ?? makeEvent();
  return {
    id: `booking-${counter}`,
    eventId: event.id,
    tickets: 2,
    unitPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * 2,
    status: 'CONFIRMED',
    bookedAt: inDays(-1),
    cancelledAt: null,
    event,
    ...overrides,
  };
}

export const regularUser: AuthUser = {
  id: 'user-1',
  name: 'Riya Patel',
  email: 'riya@example.com',
  role: 'USER',
};

export const adminUser: AuthUser = {
  id: 'admin-1',
  name: 'Admin',
  email: 'admin@example.com',
  role: 'ADMIN',
};
