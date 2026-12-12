import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    // Migrations should use the direct (non-pooled) Neon connection when available.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || '',
  },
  strict: true,
  verbose: true,
});
