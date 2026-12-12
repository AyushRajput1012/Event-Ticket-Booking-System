import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { env } from '../../src/config/env.js';
import { signAccessToken } from '../../src/lib/jwt.js';
import { authenticate } from '../../src/middleware/authenticate.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { requireAdmin } from '../../src/middleware/requireAdmin.js';

/** A tiny app with one protected and one admin-only route. */
function buildApp() {
  const app = express();
  app.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user });
  });
  app.get('/admin', authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

const app = buildApp();
const userId = '11111111-1111-4111-8111-111111111111';

describe('authenticate middleware', () => {
  it('rejects a request without an Authorization header', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a header that is not a Bearer token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Basic abc123');
    expect(res.status).toBe(401);
  });

  it('rejects a tampered / invalid token', async () => {
    const res = await request(app).get('/protected').set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a token signed with another secret', async () => {
    const forged = jwt.sign({ sub: userId, role: 'ADMIN' }, 'some-other-secret-value');
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ sub: userId, role: 'USER' }, env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('attaches the authenticated user to the request for a valid token', async () => {
    const token = signAccessToken({ id: userId, role: 'USER' });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: userId, role: 'USER' });
  });
});

describe('requireAdmin middleware', () => {
  it('blocks a regular user with 403', async () => {
    const token = signAccessToken({ id: userId, role: 'USER' });
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ADMIN_ONLY');
  });

  it('lets an admin through', async () => {
    const token = signAccessToken({ id: userId, role: 'ADMIN' });
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});
