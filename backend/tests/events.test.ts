import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { bearer, createAdmin, registerUser } from './helpers/auth.js';
import { daysFromNow, eventPayload, seedEvent } from './helpers/events.js';

const app = createApp();

let adminToken: string;
let userToken: string;

beforeEach(async () => {
  adminToken = (await createAdmin()).token;
  userToken = (await registerUser(app)).token;
});

describe('Events require authentication', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['post', '/api/events'],
  ] as const)('%s %s returns 401 without a token', async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it in API format', async () => {
    const payload = eventPayload({ code: 'cold-27', ticketPrice: 4500.5, seatsAvailable: 250 });

    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(payload);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      code: 'COLD-27',
      name: payload.name,
      venue: payload.venue,
      category: 'CONCERT',
      dateTime: payload.dateTime,
      ticketPrice: 4500.5,
      seatsAvailable: 250,
    });
  });

  it('forbids regular users with 403', async () => {
    const res = await request(app).post('/api/events').set(bearer(userToken)).send(eventPayload());
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ADMIN_ONLY');
  });

  it('rejects a duplicate event code (case-insensitive) with 409', async () => {
    await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'IPL-FINAL' }));

    const res = await request(app)
      .post('/api/events')
      .set(bearer(adminToken))
      .send(eventPayload({ code: 'ipl-final' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect(res.body.error.message).toMatch(/IPL-FINAL/);
  });

  it.each([
    ['missing code', { code: undefined }],
    ['code with spaces', { code: 'BAD CODE' }],
    ['blank name', { name: '  ' }],
    ['missing venue', { venue: undefined }],
    ['unknown category', { category: 'OPERA' }],
    ['invalid date', { dateTime: 'next friday' }],
    ['date in the past', { dateTime: daysFromNow(-1).toISOString() }],
    ['negative price', { ticketPrice: -1 }],
    ['price with 3 decimals', { ticketPrice: 10.555 }],
    ['price as text', { ticketPrice: '100' }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
  ])('rejects %s with 400', async (_label, override) => {
    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload(override));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/events', () => {
  it('returns only upcoming events, soonest first', async () => {
    await seedEvent({ name: 'Later', dateTime: daysFromNow(20) });
    await seedEvent({ name: 'Past', dateTime: daysFromNow(-2) });
    await seedEvent({ name: 'Sooner', dateTime: daysFromNow(2) });

    const res = await request(app).get('/api/events').set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { name: string }) => e.name)).toEqual(['Sooner', 'Later']);
  });

  it('converts stored paise back to rupees', async () => {
    await seedEvent({ ticketPriceCents: 99_950 });

    const res = await request(app).get('/api/events').set(bearer(userToken));

    expect(res.body[0].ticketPrice).toBe(999.5);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await seedEvent({ name: 'Coldplay Live', venue: 'DY Patil Stadium, Mumbai', category: 'CONCERT', dateTime: daysFromNow(5), ticketPriceCents: 450_000 });
    await seedEvent({ name: 'React India', venue: 'Taj Convention, Goa', category: 'CONFERENCE', dateTime: daysFromNow(15), ticketPriceCents: 299_900 });
    await seedEvent({ name: 'IPL Final', venue: 'Narendra Modi Stadium, Ahmedabad', category: 'SPORTS', dateTime: daysFromNow(25), ticketPriceCents: 350_000 });
    await seedEvent({ name: 'Old Concert', venue: 'Mumbai', category: 'CONCERT', dateTime: daysFromNow(-3), ticketPriceCents: 100_000 });
  });

  const search = (query: Record<string, string>) =>
    request(app).get('/api/events/search').query(query).set(bearer(userToken));
  const names = (body: { name: string }[]) => body.map((e) => e.name);

  it('matches name partially and case-insensitively', async () => {
    const res = await search({ name: 'coldPLAY' });
    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(['Coldplay Live']);
  });

  it('filters by venue and never returns past events', async () => {
    const res = await search({ venue: 'mumbai' });
    expect(names(res.body)).toEqual(['Coldplay Live']);
  });

  it('filters by category', async () => {
    const res = await search({ category: 'SPORTS' });
    expect(names(res.body)).toEqual(['IPL Final']);
  });

  it('filters by date range', async () => {
    const res = await search({ from: daysFromNow(10).toISOString(), to: daysFromNow(20).toISOString() });
    expect(names(res.body)).toEqual(['React India']);
  });

  it('filters by price range (in rupees)', async () => {
    const res = await search({ minPrice: '3000', maxPrice: '4000' });
    expect(names(res.body)).toEqual(['IPL Final']);
  });

  it('combines filters with AND', async () => {
    const res = await search({ venue: 'stadium', maxPrice: '4000' });
    expect(names(res.body)).toEqual(['IPL Final']);
  });

  it('treats % and _ in the search text literally', async () => {
    const res = await search({ name: '%' });
    expect(res.body).toEqual([]);
  });

  it('returns every upcoming event when no filters are given', async () => {
    const res = await search({});
    expect(names(res.body)).toEqual(['Coldplay Live', 'React India', 'IPL Final']);
  });

  it.each([
    ['from after to', { from: daysFromNow(10).toISOString(), to: daysFromNow(1).toISOString() }],
    ['minPrice above maxPrice', { minPrice: '500', maxPrice: '100' }],
    ['negative price', { minPrice: '-1' }],
    ['invalid date', { from: 'yesterday-ish' }],
    ['unknown category', { category: 'OPERA' }],
  ])('rejects %s with 400', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details', async () => {
    const event = await seedEvent({ name: 'Old name' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(adminToken))
      .send({ name: 'New name', ticketPrice: 999 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'New name', ticketPrice: 999, code: event.code });
  });

  it('allows keeping the event\'s own code', async () => {
    const event = await seedEvent({ code: 'KEEP-ME' });

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ code: 'keep-me' });

    expect(res.status).toBe(200);
  });

  it('rejects changing the code to one used by another event with 409', async () => {
    await seedEvent({ code: 'TAKEN' });
    const event = await seedEvent({ code: 'MINE' });

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_EVENT_CODE');
  });

  it('does not allow changing seats directly (use add-seats)', async () => {
    const event = await seedEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ seatsAvailable: 9999 });

    expect(res.status).toBe(400);
  });

  it('rejects an empty update with 400', async () => {
    const event = await seedEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({});
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown or malformed id', async () => {
    const unknown = await request(app)
      .put('/api/events/7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10')
      .set(bearer(adminToken))
      .send({ name: 'x' });
    const malformed = await request(app).put('/api/events/not-a-uuid').set(bearer(adminToken)).send({ name: 'x' });

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(404);
  });

  it('forbids regular users with 403', async () => {
    const event = await seedEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(userToken)).send({ name: 'x' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await seedEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(adminToken));
    const list = await request(app).get('/api/events').set(bearer(adminToken));

    expect(res.status).toBe(204);
    expect(list.body).toEqual([]);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete('/api/events/7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10').set(bearer(adminToken));
    expect(res.status).toBe(404);
  });

  it('forbids regular users with 403', async () => {
    const event = await seedEvent();
    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(userToken));
    expect(res.status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(adminToken)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
  });

  it.each([
    ['zero', 0],
    ['negative', -3],
    ['fractional', 1.5],
    ['text', 'ten'],
  ])('rejects %s seats with 400 and leaves seats unchanged', async (_label, seats) => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(adminToken)).send({ seats });
    const list = await request(app).get('/api/events').set(bearer(adminToken));

    expect(res.status).toBe(400);
    expect(list.body[0].seatsAvailable).toBe(10);
  });

  it('forbids regular users with 403', async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(userToken)).send({ seats: 5 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10/add-seats')
      .set(bearer(adminToken))
      .send({ seats: 5 });
    expect(res.status).toBe(404);
  });
});
