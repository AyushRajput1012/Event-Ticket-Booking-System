import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { SAMPLE_EVENTS, seedAdmin, seedSampleEvents } from '../src/db/seedData.js';
import { bearer } from './helpers/auth.js';

const app = createApp();
const admin = { name: 'Admin', email: 'Admin@Example.com', password: 'Admin@12345' };

async function adminToken(): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
  return res.body.token;
}

describe('seedAdmin', () => {
  it('creates an ADMIN account that can log in', async () => {
    expect(await seedAdmin(admin)).toBe('created');

    const res = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: admin.password });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('does nothing when the admin already exists with the same password', async () => {
    await seedAdmin(admin);
    expect(await seedAdmin(admin)).toBe('exists');
  });

  it('updates the admin password when it changed in the environment', async () => {
    await seedAdmin(admin);

    expect(await seedAdmin({ ...admin, password: 'adminMe@123' })).toBe('updated');

    const oldLogin = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    const newLogin = await request(app).post('/api/auth/login').send({ email: admin.email, password: 'adminMe@123' });
    expect(oldLogin.status).toBe(401);
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.user.role).toBe('ADMIN');
  });
});

describe('seedSampleEvents', () => {
  it('adds realistic sample events covering every category, a sold-out and a past event', async () => {
    const created = await seedSampleEvents();

    expect(created).toBe(SAMPLE_EVENTS.length);
    expect(new Set(SAMPLE_EVENTS.map((e) => e.category))).toEqual(
      new Set(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']),
    );
    expect(SAMPLE_EVENTS.some((e) => e.seatsAvailable === 0)).toBe(true);
    expect(SAMPLE_EVENTS.some((e) => e.daysFromNow < 0)).toBe(true);
  });

  it('lists every sample event except the past one as upcoming', async () => {
    await seedAdmin(admin);
    await seedSampleEvents();

    const res = await request(app).get('/api/events').set(bearer(await adminToken()));

    const pastCount = SAMPLE_EVENTS.filter((e) => e.daysFromNow < 0).length;
    expect(res.body).toHaveLength(SAMPLE_EVENTS.length - pastCount);
  });

  it('is safe to run twice (no duplicates)', async () => {
    await seedSampleEvents();
    expect(await seedSampleEvents()).toBe(0);
  });
});
