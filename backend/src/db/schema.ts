/**
 * Database schema (single source of truth for tables and types).
 * After changing this file run `npm run db:generate` to create a migration.
 */
import { sql } from 'drizzle-orm';
import { check, index, integer, pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['USER', 'ADMIN']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  /** Always stored trimmed and lower-cased, so uniqueness is case-insensitive. */
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: userRoleEnum('role').notNull().default('USER'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type UserRole = (typeof userRoleEnum.enumValues)[number];

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export const eventCategoryEnum = pgEnum('event_category', EVENT_CATEGORIES);

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Always stored upper-cased, so uniqueness is case-insensitive. */
    code: varchar('code', { length: 30 }).notNull().unique(),
    name: varchar('name', { length: 150 }).notNull(),
    venue: varchar('venue', { length: 200 }).notNull(),
    category: eventCategoryEnum('category').notNull(),
    dateTime: timestamp('date_time', { withTimezone: true }).notNull(),
    /** Money is stored as integer paise to avoid floating-point rounding errors. */
    ticketPriceCents: integer('ticket_price_cents').notNull(),
    seatsAvailable: integer('seats_available').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('events_date_time_idx').on(table.dateTime),
    check('events_seats_non_negative', sql`${table.seatsAvailable} >= 0`),
    check('events_price_non_negative', sql`${table.ticketPriceCents} >= 0`),
  ],
);

export type EventRow = typeof events.$inferSelect;
export type NewEventRow = typeof events.$inferInsert;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const bookingStatusEnum = pgEnum('booking_status', ['CONFIRMED', 'CANCELLED']);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    tickets: integer('tickets').notNull(),
    /** Ticket price at the moment of booking (later price changes don't affect it). */
    unitPriceCents: integer('unit_price_cents').notNull(),
    totalPriceCents: integer('total_price_cents').notNull(),
    status: bookingStatusEnum('status').notNull().default('CONFIRMED'),
    bookedAt: timestamp('booked_at', { withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    index('bookings_user_id_idx').on(table.userId),
    index('bookings_event_id_idx').on(table.eventId),
    check('bookings_tickets_positive', sql`${table.tickets} > 0`),
  ],
);

export type BookingRow = typeof bookings.$inferSelect;
export type NewBookingRow = typeof bookings.$inferInsert;
export type BookingStatus = (typeof bookingStatusEnum.enumValues)[number];
