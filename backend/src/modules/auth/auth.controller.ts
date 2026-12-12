/** HTTP layer for auth: validate input, call the service, shape the response. */
import type { Request, Response } from 'express';
import { parseOrThrow } from '../../lib/validation.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import * as authService from './auth.service.js';

export async function registerHandler(req: Request, res: Response): Promise<void> {
  const input = parseOrThrow(registerSchema, req.body);
  res.status(201).json(await authService.register(input));
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
  const input = parseOrThrow(loginSchema, req.body);
  res.status(200).json(await authService.login(input));
}
