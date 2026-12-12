/** Request validation schemas for the event endpoints. */
import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../db/schema.js';
import { clock } from '../../lib/clock.js';
import { hasAtMostTwoDecimals } from '../../lib/money.js';

const MAX_PRICE = 10_000_000;
const MAX_SEATS = 1_000_000;

const code = z
  .string({ error: 'Event code is required' })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{2,30}$/, 'Event code must be 2-30 letters, numbers or dashes');

const category = z.enum(EVENT_CATEGORIES, {
  error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
});

const futureDateTime = z
  .iso.datetime({ offset: true, error: 'dateTime must be an ISO-8601 date-time, e.g. 2027-01-15T19:30:00Z' })
  .transform((value) => new Date(value))
  .refine((date) => date.getTime() > clock.now().getTime(), 'dateTime must be in the future');

const ticketPrice = z
  .number({ error: 'Ticket price must be a number' })
  .min(0, 'Ticket price cannot be negative')
  .max(MAX_PRICE, `Ticket price cannot exceed ${MAX_PRICE}`)
  .refine(hasAtMostTwoDecimals, 'Ticket price can have at most 2 decimal places');

const eventDetails = {
  code,
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(150),
  venue: z.string({ error: 'Venue is required' }).trim().min(1, 'Venue is required').max(200),
  category,
  dateTime: futureDateTime,
  ticketPrice,
};

export const createEventSchema = z.object({
  ...eventDetails,
  seatsAvailable: z
    .number({ error: 'Seats available must be a number' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative')
    .max(MAX_SEATS),
});

/** Partial update of event details. Seats are changed only through add-seats / bookings. */
export const updateEventSchema = z
  .strictObject(
    {
      code: eventDetails.code.optional(),
      name: eventDetails.name.optional(),
      venue: eventDetails.venue.optional(),
      category: eventDetails.category.optional(),
      dateTime: eventDetails.dateTime.optional(),
      ticketPrice: eventDetails.ticketPrice.optional(),
    },
    { error: (issue) => (issue.code === 'unrecognized_keys' ? `Cannot update: ${issue.keys.join(', ')} (use add-seats to change seats)` : undefined) },
  )
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1')
    .max(MAX_SEATS),
});

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const optionalDate = z.coerce
  .date({ error: 'Must be a valid date' })
  .optional();

const optionalPrice = z.coerce.number({ error: 'Must be a number' }).min(0, 'Cannot be negative').optional();

export const searchEventsSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: z
      .string()
      .trim()
      .toUpperCase()
      .pipe(category)
      .optional(),
    from: optionalDate,
    to: optionalDate,
    minPrice: optionalPrice,
    maxPrice: optionalPrice,
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: '"from" must be before "to"', path: ['from'] })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
