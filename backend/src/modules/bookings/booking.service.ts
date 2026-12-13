/**
 * Booking business rules:
 *  - tickets: whole number >= 1, never more than the seats available
 *  - events that have started can't be booked or cancelled
 *  - the price is captured at booking time (unit + total)
 *  - only the user who booked can cancel, and only once; seats are returned
 * Seat changes and booking writes happen in one transaction.
 */
import { db } from '../../db/client.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../../errors/AppError.js';
import { clock } from '../../lib/clock.js';
import { findEventById } from '../events/event.repository.js';
import { eventNotFound } from '../events/event.service.js';
import { toBookingDto, type BookingDto } from './booking.dto.js';
import * as repo from './booking.repository.js';

export const bookingNotFound = () => new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
const eventStarted = (action: string) =>
  new ConflictError(`This event has already started and can no longer be ${action}`, 'EVENT_ALREADY_STARTED');

export async function bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingDto> {
  const now = clock.now();

  return db.transaction(async (tx) => {
    const event = await repo.reserveSeats(tx, eventId, tickets, now);

    if (!event) {
      // The atomic update didn't match - work out which rule was broken.
      const current = await findEventById(eventId);
      if (!current) throw eventNotFound();
      if (current.dateTime.getTime() <= now.getTime()) throw eventStarted('booked');
      if (current.seatsAvailable === 0) throw new ConflictError('This event is sold out', 'SOLD_OUT');
      const seatWord = current.seatsAvailable === 1 ? 'seat' : 'seats';
      throw new ConflictError(
        `Only ${current.seatsAvailable} ${seatWord} left for this event`,
        'INSUFFICIENT_SEATS',
      );
    }

    const booking = await repo.insertBooking(tx, {
      userId,
      eventId,
      tickets,
      unitPriceCents: event.ticketPriceCents,
      totalPriceCents: event.ticketPriceCents * tickets,
      bookedAt: now,
    });
    return toBookingDto(booking, event);
  });
}

export async function listUserBookings(userId: string): Promise<BookingDto[]> {
  const rows = await repo.findBookingsByUser(userId);
  return rows.map(({ booking, event }) => toBookingDto(booking, event));
}

export async function cancelBooking(userId: string, bookingId: string): Promise<BookingDto> {
  const now = clock.now();

  return db.transaction(async (tx) => {
    const found = await repo.findBookingWithEvent(tx, bookingId);
    if (!found) throw bookingNotFound();

    const { booking, event } = found;
    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings', 'NOT_BOOKING_OWNER');
    }
    if (booking.status === 'CANCELLED') {
      throw new ConflictError('This booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
    }
    if (event.dateTime.getTime() <= now.getTime()) throw eventStarted('cancelled');

    const cancelled = await repo.markCancelled(tx, bookingId, now);
    if (!cancelled) {
      // Lost a race with a simultaneous cancel request.
      throw new ConflictError('This booking has already been cancelled', 'BOOKING_ALREADY_CANCELLED');
    }
    await repo.releaseSeats(tx, event.id, booking.tickets);

    return toBookingDto(cancelled, { ...event, seatsAvailable: event.seatsAvailable + booking.tickets });
  });
}
