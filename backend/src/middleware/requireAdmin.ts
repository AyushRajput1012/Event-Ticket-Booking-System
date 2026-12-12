import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';

/** Allows the request through only for ADMIN users. Use after `authenticate`. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (req.user.role !== 'ADMIN') {
    return next(new ForbiddenError('This action is restricted to administrators', 'ADMIN_ONLY'));
  }
  next();
};
