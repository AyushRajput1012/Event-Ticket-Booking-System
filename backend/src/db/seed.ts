/**
 * Seeds the database: the admin account (from ADMIN_* env variables) and,
 * with --sample, a set of demo events.
 *
 *   npm run db:seed            -> admin only
 *   npm run db:seed:sample     -> admin + sample events
 *
 * Safe to run repeatedly: existing records are left untouched.
 */
import { pool } from './client.js';
import { seedAdmin, seedSampleEvents } from './seedData.js';

async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (email && password) {
    const result = await seedAdmin({ name: process.env.ADMIN_NAME || 'Admin', email, password });
    const messages = {
      created: `Created admin ${email}.`,
      updated: `Updated the password of admin ${email}.`,
      exists: `Admin ${email} already exists.`,
    };
    console.log(messages[result]);
  } else {
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set - skipping admin seed.');
  }

  if (process.argv.includes('--sample')) {
    const created = await seedSampleEvents();
    console.log(`Added ${created} sample event(s).`);
  }
}

main()
  .catch((error: unknown) => {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
