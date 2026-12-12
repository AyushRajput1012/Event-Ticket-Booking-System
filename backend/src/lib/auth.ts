import type { Request } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import type { AuthUser } from './jwt.js';

/** Returns the authenticated user, or throws 401 if `authenticate` did not run. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
