/**
 * Event business logic: unique codes, upcoming-only listing and search,
 * admin updates and seat management.
 */
import type { NewEventRow } from '../../db/schema.js';
import { ConflictError, NotFoundError } from '../../errors/AppError.js';
import { clock } from '../../lib/clock.js';
import { isUniqueViolation } from '../../lib/dbErrors.js';
import { rupeesToPaise } from '../../lib/money.js';
import { toEventDto, type EventDto } from './event.dto.js';
import * as repo from './event.repository.js';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './event.schemas.js';

const duplicateCode = (code: string) =>
  new ConflictError(`An event with code "${code}" already exists`, 'DUPLICATE_EVENT_CODE');

export const eventNotFound = () => new NotFoundError('Event not found', 'EVENT_NOT_FOUND');

export async function listUpcomingEvents(): Promise<EventDto[]> {
  const rows = await repo.searchEvents({ after: clock.now() });
  return rows.map(toEventDto);
}

export async function searchUpcomingEvents(query: SearchEventsQuery): Promise<EventDto[]> {
  const rows = await repo.searchEvents({
    after: clock.now(),
    name: query.name,
    venue: query.venue,
    category: query.category,
    from: query.from,
    to: query.to,
    minPriceCents: query.minPrice === undefined ? undefined : rupeesToPaise(query.minPrice),
    maxPriceCents: query.maxPrice === undefined ? undefined : rupeesToPaise(query.maxPrice),
  });
  return rows.map(toEventDto);
}

export async function createEvent(input: CreateEventInput): Promise<EventDto> {
  if (await repo.findEventByCode(input.code)) throw duplicateCode(input.code);

  try {
    const row = await repo.insertEvent({
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPriceCents: rupeesToPaise(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    });
    return toEventDto(row);
  } catch (error) {
    // Two admins creating the same code at once: the DB unique constraint decides.
    if (isUniqueViolation(error)) throw duplicateCode(input.code);
    throw error;
  }
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
  if (!(await repo.findEventById(id))) throw eventNotFound();
  if (input.code && (await repo.findEventByCode(input.code, id))) throw duplicateCode(input.code);

  const changes: Partial<NewEventRow> = {
    code: input.code,
    name: input.name,
    venue: input.venue,
    category: input.category,
    dateTime: input.dateTime,
    ticketPriceCents: input.ticketPrice === undefined ? undefined : rupeesToPaise(input.ticketPrice),
  };

  try {
    const row = await repo.updateEventById(id, changes);
    if (!row) throw eventNotFound();
    return toEventDto(row);
  } catch (error) {
    if (isUniqueViolation(error) && input.code) throw duplicateCode(input.code);
    throw error;
  }
}

export async function deleteEvent(id: string): Promise<void> {
  if (!(await repo.deleteEventById(id))) throw eventNotFound();
}

export async function addSeats(id: string, seats: number): Promise<EventDto> {
  const row = await repo.incrementSeats(id, seats);
  if (!row) throw eventNotFound();
  return toEventDto(row);
}
