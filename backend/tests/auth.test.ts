import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { verifyAccessToken } from '../src/lib/jwt.js';
import { DEFAULT_PASSWORD, registerUser } from './helpers/auth.js';

const app = createApp();

const validUser = {
  name: 'Ayush Sharma',
  email: 'ayush@example.com',
  password: 'Str0ngPass!',
};

describe('POST /api/auth/register', () => {
  it('creates a user and returns the public profile with a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      id: expect.any(String),
      name: 'Ayush Sharma',
      email: 'ayush@example.com',
      role: 'USER',
    });
    expect(res.body.token).toEqual(expect.any(String));
    expect(verifyAccessToken(res.body.token)).toMatchObject({ id: res.body.user.id, role: 'USER' });
  });

  it('never exposes the password or its hash', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(JSON.stringify(res.body)).not.toContain(validUser.password);
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('normalises the email (trim + lower-case)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  Ayush@Example.COM ' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ayush@example.com');
  });

  it('ignores any attempt to self-assign the ADMIN role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it('rejects a duplicate email (case-insensitive) with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'AYUSH@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });

  it.each([
    ['missing name', { email: 'a@b.com', password: 'Str0ngPass!' }],
    ['blank name', { name: '   ', email: 'a@b.com', password: 'Str0ngPass!' }],
    ['missing email', { name: 'A', password: 'Str0ngPass!' }],
    ['invalid email', { name: 'A', email: 'not-an-email', password: 'Str0ngPass!' }],
    ['missing password', { name: 'A', email: 'a@b.com' }],
    ['password shorter than 8 chars', { name: 'A', email: 'a@b.com', password: 'short1' }],
  ])('rejects %s with 400', async (_label, body) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toEqual(expect.any(String));
  });
});

describe('POST /api/auth/login', () => {
  it('returns the user and a JWT for valid credentials', async () => {
    const { user } = await registerUser(app, { email: 'login@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, email: 'login@example.com', role: 'USER' });
    expect(verifyAccessToken(res.body.token).id).toBe(user.id);
  });

  it('accepts the email in any letter case', async () => {
    await registerUser(app, { email: 'case@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'CASE@Example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with a generic 401', async () => {
    await registerUser(app, { email: 'wrong@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'WrongPass!1' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects an unknown email with the same generic 401 (no user enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects a request without credentials with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
