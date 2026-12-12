import request from 'supertest';
import type { Express } from 'express';
import { createUser } from '../../src/modules/auth/user.repository.js';
import { hashPassword } from '../../src/lib/password.js';
import { signAccessToken } from '../../src/lib/jwt.js';

export const DEFAULT_PASSWORD = 'Password@123';

/** Registers a regular user through the API and returns `{ user, token }`. */
export async function registerUser(
  app: Express,
  overrides: Partial<{ name: string; email: string; password: string }> = {},
) {
  const payload = {
    name: 'Test User',
    email: `user${Math.random().toString(36).slice(2, 10)}@example.com`,
    password: DEFAULT_PASSWORD,
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body as { user: { id: string; email: string; role: string }; token: string };
}

/** Creates an ADMIN directly in the database (admins cannot self-register). */
export async function createAdmin(email = 'admin@example.com') {
  const user = await createUser({
    name: 'Admin',
    email,
    passwordHash: await hashPassword(DEFAULT_PASSWORD),
    role: 'ADMIN',
  });
  return { user, token: signAccessToken({ id: user.id, role: user.role }) };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
