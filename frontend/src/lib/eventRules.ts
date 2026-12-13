/**
 * Client-side mirror of the booking rules, used to enable/disable buttons.
 * The backend remains the source of truth and enforces the same rules.
 */
import type { Booking, EventItem } from '../types';

export function isSoldOut(event: EventItem): boolean {
  return event.seatsAvailable <= 0;
}

export function hasStarted(event: EventItem, now: Date = new Date()): boolean {
  return new Date(event.dateTime).getTime() <= now.getTime();
}

/** Why an event can't be booked right now, or `null` if it can. */
export function bookingBlockReason(event: EventItem, now: Date = new Date()): string | null {
  if (hasStarted(event, now)) return 'Event started';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}

export function canCancelBooking(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.event, now);
}
