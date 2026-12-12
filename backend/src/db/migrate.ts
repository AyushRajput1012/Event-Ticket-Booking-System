/**
 * CLI entry point: applies pending migrations to the configured database.
 * Usage: npm run db:migrate
 */
import { env } from '../config/env.js';
import { runMigrations } from './migrator.js';

runMigrations(env.DIRECT_URL || env.DATABASE_URL)
  .then(() => console.log('Migrations applied successfully.'))
  .catch((error: unknown) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
