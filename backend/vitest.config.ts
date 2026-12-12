import fs from 'node:fs';
import { parse } from 'dotenv';
import { defineConfig } from 'vitest/config';

/** Test-only environment (separate database!). See the TESTS section in .env.example. */
const testEnv = fs.existsSync('.env.test') ? parse(fs.readFileSync('.env.test')) : {};

export default defineConfig({
  test: {
    environment: 'node',
    env: { ...testEnv, NODE_ENV: 'test' },
    globalSetup: ['./tests/setup/globalSetup.ts'],
    setupFiles: ['./tests/setup/perFile.ts'],
    // All test files share one database, so run them one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/db/migrate.ts', 'src/db/seed.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
