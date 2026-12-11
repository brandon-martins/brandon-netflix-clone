import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { TEST_ORIGIN, makeApp } from './helpers.js';

const creds = { email: 'Reviewer@Example.com', password: 'a-good-password' };

const cookieOf = (res: request.Response) =>
  (res.headers['set-cookie'] as unknown as string[]) ?? [];

describe('POST /api/auth/register', () => {
  it('creates an account and sets a secure session cookie', async () => {
    const res = await request(makeApp()).post('/api/auth/register').send(creds);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'reviewer@example.com',
      displayName: 'reviewer',
      isGuest: false,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    const cookie = cookieOf(res).join(';');
    expect(cookie).toContain('nr_session=');
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('rejects a duplicate email with 409', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(creds);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...creds, email: 'reviewer@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it.each([
    [{ email: 'not-an-email', password: 'a-good-password' }, /email/i],
    [{ email: 'a@example.com', password: 'short' }, /password/i],
    [{ email: 'a@example.com' }, /password/i],
    [{}, /./],
  ])('rejects invalid input %j', async (body, message) => {
    const res = await request(makeApp()).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(message);
  });
});

describe('sessions', () => {
  it('logs in, reads /me with the cookie, and logs out', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(creds);

    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send(creds);
    expect(login.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('reviewer@example.com');

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);
    const after = await agent.get('/api/auth/me');
    expect(after.status).toBe(200);
    expect(after.body).toEqual({ user: null });
  });

  it('answers "nobody" with 200 and null, not an error, without a cookie', async () => {
    const res = await request(makeApp()).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
  });

  it('treats a forged cookie as signed out and clears it', async () => {
    const res = await request(makeApp())
      .get('/api/auth/me')
      .set('Cookie', 'nr_session=forged.token.value');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
    expect(cookieOf(res).join(';')).toMatch(/nr_session=;/);
  });

  it('still protects routes that need a signed-in user', async () => {
    const res = await request(makeApp()).get('/api/my-list');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('gives an identical response for a wrong password and an unknown email', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(creds);
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ ...creds, password: 'wrong-password' });
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'x@example.com', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });
});

describe('POST /api/auth/guest', () => {
  it('creates a signed-in guest that expires in about a week', async () => {
    const agent = request.agent(makeApp());
    const res = await agent.post('/api/auth/guest');
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ isGuest: true, displayName: 'Guest', email: null });
    const days = (Date.parse(res.body.user.expiresAt) - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);
    expect((await agent.get('/api/auth/me')).body.user.isGuest).toBe(true);
  });

  it('is rate limited to 5 per hour per visitor', async () => {
    const app = makeApp();
    for (let i = 0; i < 5; i++)
      expect((await request(app).post('/api/auth/guest')).status).toBe(201);
    const blocked = await request(app).post('/api/auth/guest');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('cross-site protection', () => {
  it('rejects state-changing requests from another origin', async () => {
    const res = await request(makeApp())
      .post('/api/auth/guest')
      .set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('BAD_ORIGIN');
  });

  it('allows requests from the sites own host, and still rejects other sites', async () => {
    const app = makeApp();
    const same = await request(app)
      .post('/api/auth/guest')
      .set('Host', 'nightreel.example')
      .set('Origin', 'https://nightreel.example');
    expect(same.status).toBe(201);
    const lookalike = await request(app)
      .post('/api/auth/guest')
      .set('Host', 'nightreel.example')
      .set('Origin', 'https://nightreel.example.evil.test');
    expect(lookalike.status).toBe(403);
    const clientLookalike = await request(app)
      .post('/api/auth/guest')
      .set('Origin', `${TEST_ORIGIN}.evil.test`);
    expect(clientLookalike.status).toBe(403);
    const garbage = await request(app).post('/api/auth/guest').set('Origin', 'not a url');
    expect(garbage.status).toBe(403);
  });

  it('allows the real client origin and requests with no Origin header', async () => {
    const app = makeApp();
    expect((await request(app).post('/api/auth/guest').set('Origin', TEST_ORIGIN)).status).toBe(
      201,
    );
    expect((await request(app).post('/api/auth/guest')).status).toBe(201);
  });
});
