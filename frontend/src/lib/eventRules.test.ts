import { describe, expect, it } from 'vitest';
import { inDays, makeBooking, makeEvent } from '../test/fixtures';
import { bookingBlockReason, canCancelBooking, hasStarted, isSoldOut } from './eventRules';

describe('event rules', () => {
  it('detects a sold-out event', () => {
    expect(isSoldOut(makeEvent({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(makeEvent({ seatsAvailable: 1 }))).toBe(false);
  });

  it('detects an event that has already started', () => {
    expect(hasStarted(makeEvent({ dateTime: inDays(-1) }))).toBe(true);
    expect(hasStarted(makeEvent({ dateTime: inDays(1) }))).toBe(false);
  });

  it('explains why an event cannot be booked, or returns null when it can', () => {
    expect(bookingBlockReason(makeEvent())).toBeNull();
    expect(bookingBlockReason(makeEvent({ seatsAvailable: 0 }))).toBe('Sold out');
    expect(bookingBlockReason(makeEvent({ dateTime: inDays(-1) }))).toBe('Event started');
  });

  it('only allows cancelling confirmed bookings for events that have not started', () => {
    expect(canCancelBooking(makeBooking())).toBe(true);
    expect(canCancelBooking(makeBooking({ status: 'CANCELLED' }))).toBe(false);
    expect(canCancelBooking(makeBooking({ event: makeEvent({ dateTime: inDays(-1) }) }))).toBe(false);
  });
});
