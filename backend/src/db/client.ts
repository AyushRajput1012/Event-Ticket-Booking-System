/**
 * Database connection (node-postgres pool + Drizzle ORM).
 *
 * Works with Neon out of the box: use the pooled connection string
 * (with `sslmode=require`) as DATABASE_URL.
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { env } from '../config/env.js';
import * as schema from './schema.js';

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
});

export const db = drizzle(pool, { schema });

export type Database = typeof db;

/** A transaction handle, usable anywhere `db` is. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** Either the shared connection or an open transaction. */
export type DbExecutor = Database | Transaction;
