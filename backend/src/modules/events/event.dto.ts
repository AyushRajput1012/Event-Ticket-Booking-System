import type { EventCategory, EventRow } from '../../db/schema.js';
import { paiseToRupees } from '../../lib/money.js';

/** Event as exposed by the API (prices in rupees, dates as ISO strings). */
export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(row: EventRow): EventDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.dateTime.toISOString(),
    ticketPrice: paiseToRupees(row.ticketPriceCents),
    seatsAvailable: row.seatsAvailable,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
