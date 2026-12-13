import request from 'supertest';
import { describe, expect, it } from 'vitest';
import deployedApp, { createApp } from '../src/app.js';

const app = createApp();

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('Unknown routes and bad input', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('Default export (used by Vercel)', () => {
  it('is a ready-to-serve app instance', async () => {
    const res = await request(deployedApp).get('/api/health');
    expect(res.status).toBe(200);
  });
});
