/**
 * Seed data and idempotent seeding functions (used by `npm run db:seed` and tests).
 * Sample event dates are relative to "now" so the demo always has upcoming events.
 */
import { hashPassword, verifyPassword } from '../lib/password.js';
import { createUser, findUserByEmail, updateUserPasswordHash } from '../modules/auth/user.repository.js';
import { findEventByCode, insertEvent } from '../modules/events/event.repository.js';
import type { EventCategory } from './schema.js';

export interface SampleEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** Days from today (negative = already happened). */
  daysFromNow: number;
  /** Local start time in India (IST, UTC+05:30), "HH:MM". */
  timeIST: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export const SAMPLE_EVENTS: SampleEvent[] = [
  { code: 'COLDPLAY-MUM', name: 'Coldplay: Music of the Spheres', venue: 'DY Patil Stadium, Navi Mumbai', category: 'CONCERT', daysFromNow: 9, timeIST: '19:30', ticketPrice: 4500, seatsAvailable: 12 },
  { code: 'NH7-PUNE', name: 'NH7 Weekender', venue: 'Mahalaxmi Lawns, Pune', category: 'CONCERT', daysFromNow: 30, timeIST: '16:00', ticketPrice: 2200, seatsAvailable: 800 },
  { code: 'ARIJIT-DEL', name: 'Arijit Singh Live', venue: 'Jawaharlal Nehru Stadium, New Delhi', category: 'CONCERT', daysFromNow: 18, timeIST: '19:00', ticketPrice: 2999, seatsAvailable: 0 },
  { code: 'REACT-IND', name: 'React India Conference', venue: 'Taj Convention Centre, Goa', category: 'CONFERENCE', daysFromNow: 16, timeIST: '10:00', ticketPrice: 2999, seatsAvailable: 240 },
  { code: 'TEDX-BLR', name: 'TEDx Bengaluru', venue: 'Chowdiah Memorial Hall, Bengaluru', category: 'CONFERENCE', daysFromNow: 12, timeIST: '09:30', ticketPrice: 1200, seatsAvailable: 18 },
  { code: 'IPL-FINAL', name: 'IPL Final: MI vs CSK', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'SPORTS', daysFromNow: 21, timeIST: '19:30', ticketPrice: 3500, seatsAvailable: 150 },
  { code: 'ISL-KOL', name: 'ISL: Mohun Bagan vs East Bengal', venue: 'Salt Lake Stadium, Kolkata', category: 'SPORTS', daysFromNow: 6, timeIST: '19:30', ticketPrice: 650, seatsAvailable: 500 },
  { code: 'MUGHAL-E-AZAM', name: 'Mughal-e-Azam: The Musical', venue: 'NCPA, Mumbai', category: 'THEATRE', daysFromNow: 5, timeIST: '20:00', ticketPrice: 1800, seatsAvailable: 64 },
  { code: 'TUMHARI-AMRITA', name: 'Tumhari Amrita', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', daysFromNow: 25, timeIST: '18:30', ticketPrice: 900, seatsAvailable: 9 },
  { code: 'SUNBURN-PAST', name: 'Sunburn Arena (already happened)', venue: 'Vagator, Goa', category: 'CONCERT', daysFromNow: -3, timeIST: '18:00', ticketPrice: 1999, seatsAvailable: 120 },
];

const IST_OFFSET_MINUTES = 330;

/** Date `days` from today at the given IST wall-clock time. */
function istDate(days: number, timeIST: string, now = new Date()): Date {
  const [hours = 0, minutes = 0] = timeIST.split(':').map(Number);
  const date = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hours, minutes - IST_OFFSET_MINUTES, 0, 0);
  return date;
}

/**
 * Creates the admin account, or - if it already exists - makes sure its password
 * matches the one configured in the environment (so changing ADMIN_PASSWORD and
 * re-running the seed rotates the password).
 */
export async function seedAdmin(
  admin: { name: string; email: string; password: string },
): Promise<'created' | 'updated' | 'exists'> {
  const email = admin.email.trim().toLowerCase();
  const existing = await findUserByEmail(email);

  if (!existing) {
    await createUser({ name: admin.name, email, passwordHash: await hashPassword(admin.password), role: 'ADMIN' });
    return 'created';
  }
  if (await verifyPassword(admin.password, existing.passwordHash)) return 'exists';

  await updateUserPasswordHash(existing.id, await hashPassword(admin.password));
  return 'updated';
}

/** Inserts sample events whose code isn't taken yet. Returns how many were added. */
export async function seedSampleEvents(now = new Date()): Promise<number> {
  let created = 0;
  for (const sample of SAMPLE_EVENTS) {
    if (await findEventByCode(sample.code)) continue;
    await insertEvent({
      code: sample.code,
      name: sample.name,
      venue: sample.venue,
      category: sample.category,
      dateTime: istDate(sample.daysFromNow, sample.timeIST, now),
      ticketPriceCents: Math.round(sample.ticketPrice * 100),
      seatsAvailable: sample.seatsAvailable,
    });
    created += 1;
  }
  return created;
}
