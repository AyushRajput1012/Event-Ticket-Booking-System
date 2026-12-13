import type { BookingRow, BookingStatus, EventRow } from '../../db/schema.js';
import { paiseToRupees } from '../../lib/money.js';
import { toEventDto, type EventDto } from '../events/event.dto.js';

/** Booking as exposed by the API (prices in rupees, dates as ISO strings). */
export interface BookingDto {
  id: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventDto;
}

export function toBookingDto(booking: BookingRow, event: EventRow): BookingDto {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPrice: paiseToRupees(booking.unitPriceCents),
    totalPrice: paiseToRupees(booking.totalPriceCents),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    event: toEventDto(event),
  };
}
