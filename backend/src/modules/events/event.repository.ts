/** Data access for events. No business rules live here. */
import { and, asc, eq, gt, gte, ilike, lte, ne, sql, type SQL } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { events, type EventCategory, type EventRow, type NewEventRow } from '../../db/schema.js';

export interface EventSearchCriteria {
  after: Date;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPriceCents?: number;
  maxPriceCents?: number;
}

/** Escapes LIKE wildcards so user input is matched literally. */
function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

export async function insertEvent(data: NewEventRow): Promise<EventRow> {
  const [event] = await db.insert(events).values(data).returning();
  if (!event) throw new Error('Failed to create event');
  return event;
}

export async function findEventById(id: string): Promise<EventRow | undefined> {
  const [event] = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return event;
}

/** Finds an event with this code, optionally ignoring one event (for updates). */
export async function findEventByCode(code: string, excludeId?: string): Promise<EventRow | undefined> {
  const conditions = [eq(events.code, code)];
  if (excludeId) conditions.push(ne(events.id, excludeId));
  const [event] = await db.select().from(events).where(and(...conditions)).limit(1);
  return event;
}

export async function searchEvents(criteria: EventSearchCriteria): Promise<EventRow[]> {
  const conditions: SQL[] = [gt(events.dateTime, criteria.after)];
  if (criteria.name) conditions.push(ilike(events.name, containsPattern(criteria.name)));
  if (criteria.venue) conditions.push(ilike(events.venue, containsPattern(criteria.venue)));
  if (criteria.category) conditions.push(eq(events.category, criteria.category));
  if (criteria.from) conditions.push(gte(events.dateTime, criteria.from));
  if (criteria.to) conditions.push(lte(events.dateTime, criteria.to));
  if (criteria.minPriceCents !== undefined) conditions.push(gte(events.ticketPriceCents, criteria.minPriceCents));
  if (criteria.maxPriceCents !== undefined) conditions.push(lte(events.ticketPriceCents, criteria.maxPriceCents));

  return db
    .select()
    .from(events)
    .where(and(...conditions))
    .orderBy(asc(events.dateTime), asc(events.name));
}

export async function updateEventById(id: string, data: Partial<NewEventRow>): Promise<EventRow | undefined> {
  const [event] = await db.update(events).set(data).where(eq(events.id, id)).returning();
  return event;
}

export async function deleteEventById(id: string): Promise<boolean> {
  const deleted = await db.delete(events).where(eq(events.id, id)).returning({ id: events.id });
  return deleted.length > 0;
}

/** Atomically increments the seat count (no read-modify-write race). */
export async function incrementSeats(id: string, seats: number): Promise<EventRow | undefined> {
  const [event] = await db
    .update(events)
    .set({ seatsAvailable: sql`${events.seatsAvailable} + ${seats}` })
    .where(eq(events.id, id))
    .returning();
  return event;
}
