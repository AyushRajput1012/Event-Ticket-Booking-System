/** Data access for bookings (and the seat updates that go with them). */
import { and, desc, eq, gt, gte, sql } from 'drizzle-orm';
import { db, type DbExecutor } from '../../db/client.js';
import {
  bookings,
  events,
  type BookingRow,
  type EventRow,
  type NewBookingRow,
} from '../../db/schema.js';

export interface BookingWithEvent {
  booking: BookingRow;
  event: EventRow;
}

/**
 * Takes `tickets` seats from an event in a single atomic UPDATE, but only if
 * enough seats remain and the event hasn't started. Returns the updated event,
 * or undefined when the conditions weren't met. Because the check and the
 * decrement happen in one statement, concurrent bookings can never oversell.
 */
export async function reserveSeats(
  executor: DbExecutor,
  eventId: string,
  tickets: number,
  now: Date,
): Promise<EventRow | undefined> {
  const [event] = await executor
    .update(events)
    .set({ seatsAvailable: sql`${events.seatsAvailable} - ${tickets}` })
    .where(and(eq(events.id, eventId), gte(events.seatsAvailable, tickets), gt(events.dateTime, now)))
    .returning();
  return event;
}

export async function releaseSeats(executor: DbExecutor, eventId: string, tickets: number): Promise<void> {
  await executor
    .update(events)
    .set({ seatsAvailable: sql`${events.seatsAvailable} + ${tickets}` })
    .where(eq(events.id, eventId));
}

export async function insertBooking(executor: DbExecutor, data: NewBookingRow): Promise<BookingRow> {
  const [booking] = await executor.insert(bookings).values(data).returning();
  if (!booking) throw new Error('Failed to create booking');
  return booking;
}

export async function findBookingWithEvent(
  executor: DbExecutor,
  bookingId: string,
): Promise<BookingWithEvent | undefined> {
  const [row] = await executor
    .select({ booking: bookings, event: events })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.id, bookingId))
    .limit(1);
  return row;
}

/**
 * Marks a booking cancelled only if it is still confirmed (one atomic UPDATE),
 * so two simultaneous cancel requests can't both succeed.
 */
export async function markCancelled(
  executor: DbExecutor,
  bookingId: string,
  now: Date,
): Promise<BookingRow | undefined> {
  const [booking] = await executor
    .update(bookings)
    .set({ status: 'CANCELLED', cancelledAt: now })
    .where(and(eq(bookings.id, bookingId), eq(bookings.status, 'CONFIRMED')))
    .returning();
  return booking;
}

export async function findBookingsByUser(userId: string): Promise<BookingWithEvent[]> {
  return db
    .select({ booking: bookings, event: events })
    .from(bookings)
    .innerJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.userId, userId))
    .orderBy(desc(bookings.bookedAt), desc(bookings.id));
}
