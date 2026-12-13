const request = require('supertest');
const jwt = require('jsonwebtoken');
const createApp = require('../../src/app');
const { useTestDatabase, User } = require('../helpers/db');
const { createUser, createUserWithToken, DEFAULT_PASSWORD } = require('../helpers/factories');

const app = createApp();

const validRegistration = (overrides = {}) => ({
  name: 'Asha Patel',
  email: 'asha@example.com',
  password: 'SecurePass1',
  ...overrides,
});

useTestDatabase();

describe('POST /api/auth/register', () => {
  it('creates a USER account and returns a token without exposing the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(validRegistration());

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha Patel',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('stores a bcrypt hash, never the plain-text password', async () => {
    await request(app).post('/api/auth/register').send(validRegistration());

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+password');
    expect(stored.password).not.toBe('SecurePass1');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  it('normalises the email to lower case', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ email: '  Asha@Example.COM ' }));

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('ignores any attempt to self-assign the ADMIN role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validRegistration(), role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validRegistration());

    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ email: 'ASHA@example.com', name: 'Someone Else' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
    expect(await User.countDocuments()).toBe(1);
  });

  it('rejects an invalid email with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send(validRegistration({ email: 'not-an-email' }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
    );
  });

  it.each([
    ['too short', 'Ab1'],
    ['without a number', 'OnlyLetters'],
    ['without a letter', '12345678'],
  ])('rejects a password that is %s', async (_label, password) => {
    const res = await request(app).post('/api/auth/register').send(validRegistration({ password }));

    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
    );
    expect(await User.countDocuments()).toBe(0);
  });

  it('rejects a missing name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'asha@example.com', password: 'SecurePass1' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('name');
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token and the user for correct credentials', async () => {
    const user = await createUser({ email: 'login@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, role: 'USER' });
    const payload = jwt.decode(res.body.token);
    expect(payload).toMatchObject({ sub: user.id, role: 'USER' });
  });

  it('rejects a wrong password with 401', async () => {
    await createUser({ email: 'login@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'WrongPass1' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('gives the same error for an unknown email, so accounts cannot be discovered', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Whatever1' });

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
  });

  it('rejects a missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'login@example.com' });

    expect(res.status).toBe(400);
  });
});

describe('JWT authentication', () => {
  it('returns the current user for a valid token', async () => {
    const { user, auth } = await createUserWithToken();

    const res = await request(app).get('/api/auth/me').set('Authorization', auth);

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  it('rejects a request without a token with 401', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects a malformed Authorization header', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Token abc');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('rejects a tampered token with 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.jwt');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a token signed with a different secret', async () => {
    const user = await createUser();
    const forged = jwt.sign({ sub: user.id, role: 'ADMIN' }, 'attacker-secret');

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const user = await createUser();
    const expired = jwt.sign({ sub: user.id, role: 'USER' }, process.env.JWT_SECRET, {
      expiresIn: -10,
    });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { user, auth } = await createUserWithToken();
    await User.deleteOne({ _id: user._id });

    const res = await request(app).get('/api/auth/me').set('Authorization', auth);

    expect(res.status).toBe(401);
  });
});

describe('Unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
