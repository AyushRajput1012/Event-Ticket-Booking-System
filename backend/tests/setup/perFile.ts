/**
 * Runs in every test file: start each test with an empty database and
 * close the connection pool when the file finishes.
 */
import { afterAll, beforeEach } from 'vitest';
import { pool } from '../../src/db/client.js';
import { resetDatabase } from '../helpers/db.js';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await pool.end();
});
