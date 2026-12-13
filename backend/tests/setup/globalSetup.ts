/**
 * Runs once before the whole test suite: brings the test database schema
 * up to date by applying all migrations.
 */
import fs from 'node:fs';
import { parse } from 'dotenv';
import { runMigrations } from '../../src/db/migrator.js';

export default async function globalSetup(): Promise<void> {
  const fileEnv = fs.existsSync('.env.test') ? parse(fs.readFileSync('.env.test')) : {};
  const url = process.env.DATABASE_URL || fileEnv.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL for tests is missing. Create backend/.env.test (see the TESTS section in .env.example).');
  }
  await runMigrations(url);
}
