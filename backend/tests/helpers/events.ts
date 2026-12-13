import { insertEvent } from '../../src/modules/events/event.repository.js';

const DAY = 24 * 60 * 60 * 1000;
export const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

let counter = 0;

/** Valid body for POST /api/events (API format: rupees + ISO date). */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return {
    code: `EVT-${counter}`,
    name: `Test Event ${counter}`,
    venue: 'Jio World Centre, Mumbai',
    category: 'CONCERT',
    dateTime: daysFromNow(10).toISOString(),
    ticketPrice: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

/**
 * Inserts an event straight into the database (bypassing API validation),
 * e.g. to create events in the past.
 */
export async function seedEvent(
  overrides: Partial<{
    code: string;
    name: string;
    venue: string;
    category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
    dateTime: Date;
    ticketPriceCents: number;
    seatsAvailable: number;
  }> = {},
) {
  counter += 1;
  return insertEvent({
    code: `SEED-${counter}`,
    name: `Seeded Event ${counter}`,
    venue: 'NCPA, Mumbai',
    category: 'THEATRE',
    dateTime: daysFromNow(10),
    ticketPriceCents: 150_000,
    seatsAvailable: 50,
    ...overrides,
  });
}
