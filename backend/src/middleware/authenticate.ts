import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { verifyAccessToken } from '../lib/jwt.js';

/**
 * Requires a valid `Authorization: Bearer <jwt>` header and
 * attaches the authenticated user to `req.user`.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  const [scheme, token] = header?.split(' ') ?? [];

  if (scheme !== 'Bearer' || !token) {
    return next(new UnauthorizedError('Missing bearer token'));
  }

  req.user = verifyAccessToken(token);
  next();
};
