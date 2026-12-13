/**
 * Express application factory.
 *
 * Kept separate from `server.ts` (which calls `listen`) so tests can
 * exercise the full HTTP stack with Supertest without opening a port.
 */
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { allowedOrigins } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { bookingRouter } from './modules/bookings/booking.routes.js';
import { eventRouter } from './modules/events/event.routes.js';

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: allowedOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);
  app.use('/api/bookings', bookingRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

/**
 * Ready-made app instance. Vercel detects `src/app.ts` and serves its default
 * export as a serverless function (locally, `server.ts` calls listen instead).
 */
const app = createApp();
export default app;
