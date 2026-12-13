/** Mock API server (MSW) shared by all tests. Tests add handlers with `server.use(...)`. */
import { setupServer } from 'msw/node';

export const server = setupServer();

/** Matches the API no matter which origin axios resolves the base URL against. */
export const api = (path: string) => `*/api${path}`;
