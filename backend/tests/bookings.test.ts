import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { updateEventById } from '../src/modules/events/event.repository.js';
import { bearer, createAdmin, registerUser } from './helpers/auth.js';
import { daysFromNow, seedEvent } from './helpers/events.js';

const app = createApp();

let userToken: string;
let otherToken: string;
let adminToken: string;

beforeEach(async () => {
  userToken = (await registerUser(app)).token;
  otherToken = (await registerUser(app)).token;
  adminToken = (await createAdmin()).token;
});

const book = (eventId: string, body: unknown, token = userToken) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);

const seatsOf = async (eventId: string) => {
  const res = await request(app).get('/api/events').set(bearer(adminToken));
  return (res.body as { id: string; seatsAvailable: number }[]).find((e) => e.id === eventId)?.seatsAvailable;
};

const myBookings = async (token = userToken) => (await request(app).get('/api/bookings/me').set(bearer(token))).body;

describe('POST /api/events/:id/book', () => {
  it('books tickets, records the booking and decreases seats', async () => {
    const event = await seedEvent({ seatsAvailable: 10, ticketPriceCents: 150_050 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      eventId: event.id,
      tickets: 3,
      unitPrice: 1500.5,
      totalPrice: 4501.5,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
      cancelledAt: null,
      event: { id: event.id, name: event.name },
    });
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('requires authentication', async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['text', '2'],
    ['null', null],
    ['missing', undefined],
  ])('rejects a %s ticket count with 400 and leaves seats unchanged', async (_label, tickets) => {
    const event = await seedEvent({ seatsAvailable: 10 });

    const res = await book(event.id, { tickets });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const event = await seedEvent({ seatsAvailable: 2 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
    expect(res.body.error.message).toMatch(/only 2 seats/i);
    expect(await seatsOf(event.id)).toBe(2);
  });

  it('allows booking the last remaining seats, then reports the event as sold out', async () => {
    const event = await seedEvent({ seatsAvailable: 2 });

    const first = await book(event.id, { tickets: 2 });
    const second = await book(event.id, { tickets: 1 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('SOLD_OUT');
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await seedEvent({ dateTime: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 for an unknown or malformed event id', async () => {
    expect((await book('7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10', { tickets: 1 })).status).toBe(404);
    expect((await book('nope', { tickets: 1 })).status).toBe(404);
  });

  it('keeps the ticket price from the time of booking when the event price changes later', async () => {
    const event = await seedEvent({ ticketPriceCents: 100_000 });
    await book(event.id, { tickets: 2 });

    await updateEventById(event.id, { ticketPriceCents: 500_000 });

    const [booking] = await myBookings();
    expect(booking).toMatchObject({ unitPrice: 1000, totalPrice: 2000 });
  });

  it('never oversells when many people book the last seats at the same time', async () => {
    const event = await seedEvent({ seatsAvailable: 3 });

    const results = await Promise.all(Array.from({ length: 6 }, () => book(event.id, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(3);
    expect(await seatsOf(event.id)).toBe(0);
  });
});

describe('GET /api/bookings/me', () => {
  it("returns only the logged-in user's bookings, newest first, with event details", async () => {
    const jazz = await seedEvent({ name: 'Jazz Night' });
    const play = await seedEvent({ name: 'The Play' });
    await book(jazz.id, { tickets: 1 });
    await book(play.id, { tickets: 2 });
    await book(jazz.id, { tickets: 4 }, otherToken);

    const bookings = await myBookings();

    expect(bookings).toHaveLength(2);
    expect(bookings.map((b: { event: { name: string } }) => b.event.name)).toEqual(['The Play', 'Jazz Night']);
  });

  it('returns an empty list when the user has no bookings', async () => {
    expect(await myBookings()).toEqual([]);
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('drops bookings of an event the admin deleted', async () => {
    const event = await seedEvent();
    await book(event.id, { tickets: 1 });

    await request(app).delete(`/api/events/${event.id}`).set(bearer(adminToken));

    expect(await myBookings()).toEqual([]);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const cancel = (bookingId: string, token = userToken) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

  it('cancels the booking and returns its tickets to the event', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 4 })).body;

    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: 'CANCELLED', cancelledAt: expect.any(String) });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('does not let another user cancel it', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 4 })).body;

    const res = await cancel(booking.id, otherToken);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_BOOKING_OWNER');
    expect(await seatsOf(event.id)).toBe(6);
  });

  it('does not let an admin cancel someone else\'s booking either', async () => {
    const event = await seedEvent();
    const booking = (await book(event.id, { tickets: 1 })).body;

    expect((await cancel(booking.id, adminToken)).status).toBe(403);
  });

  it('cannot be cancelled twice (seats are returned only once)', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 4 })).body;

    await cancel(booking.id);
    const second = await cancel(booking.id);

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot be cancelled once the event has started', async () => {
    const event = await seedEvent({ seatsAvailable: 10 });
    const booking = (await book(event.id, { tickets: 2 })).body;
    await updateEventById(event.id, { dateTime: daysFromNow(-1) });

    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    const [stored] = await myBookings();
    expect(stored.status).toBe('CONFIRMED');
  });

  it('returns 404 for an unknown or malformed booking id', async () => {
    expect((await cancel('7f1c7f62-7a2b-4c39-9d7e-2f4f5f1a9b10')).status).toBe(404);
    expect((await cancel('nope')).status).toBe(404);
  });
});
