import { authResponseSchema, problemDetailsSchema, sessionsResponseSchema } from '@jobjam/shared';
import request from 'supertest';
import { hashSessionToken } from '../src/auth/session-token.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestApp,
  problemOf,
  resetDatabase,
  type TestApp,
  uniqueEmail,
  WEB_ORIGIN,
} from './test-app.js';

const PASSWORD = 'correct-horse-battery';

describe('auth (integration)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await t.close();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
  });

  async function register(email = uniqueEmail()) {
    const agent = request.agent(t.server);
    const res = await agent
      .post('/api/v1/auth/register')
      .set('Origin', WEB_ORIGIN)
      .send({ email, password: PASSWORD, name: 'Test User' });
    expect(res.status).toBe(201);
    return { agent, email, user: authResponseSchema.parse(res.body).user };
  }

  it('GET /health reports database and redis up', async () => {
    const res = await request(t.server).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', checks: { database: 'up', redis: 'up' } });
  });

  it('register → me → logout → login → me', async () => {
    const { agent, email, user } = await register();
    expect(user.email).toBe(email);
    expect(user).not.toHaveProperty('passwordHash');

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(authResponseSchema.parse(me.body).user.id).toBe(user.id);

    const logout = await agent.post('/api/v1/auth/logout').set('Origin', WEB_ORIGIN);
    expect(logout.status).toBe(204);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(401);

    const login = await agent
      .post('/api/v1/auth/login')
      .set('Origin', WEB_ORIGIN)
      .send({ email: email.toUpperCase(), password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie']?.[0]).toMatch(/^jj_session=.+; .*HttpOnly.*SameSite=Lax/i);
    expect((await agent.get('/api/v1/auth/me')).status).toBe(200);

    const actions = await t.prisma.auditLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
      select: { action: true },
    });
    expect(actions.map((a) => a.action)).toEqual(['auth.register', 'auth.logout', 'auth.login']);
  });

  it('stores only a hash of the session token', async () => {
    const res = await request(t.server)
      .post('/api/v1/auth/register')
      .send({ email: uniqueEmail(), password: PASSWORD });
    const token = /jj_session=([^;]+)/.exec(String(res.headers['set-cookie']?.[0]))?.[1];
    expect(token).toMatch(/^[\w-]{43}$/);

    const session = await t.prisma.session.findFirstOrThrow({
      where: { userId: authResponseSchema.parse(res.body).user.id },
    });
    expect(session.tokenHash).not.toBe(token);
    expect(session.tokenHash).toBe(hashSessionToken(String(token)));
  });

  it('returns the same generic 401 for a wrong password and an unknown email', async () => {
    const { email } = await register();
    const wrongPassword = await request(t.server)
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' });
    const unknownEmail = await request(t.server)
      .post('/api/v1/auth/login')
      .send({ email: uniqueEmail('ghost'), password: 'wrong-password' });

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(res.headers['content-type']).toContain('application/problem+json');
      const problem = problemDetailsSchema.parse(res.body);
      expect(problem.code).toBe('INVALID_CREDENTIALS');
      expect(problem.detail).toBeUndefined();
    }
    expect(await t.prisma.auditLog.count({ where: { action: 'auth.login_failed' } })).toBe(2);
  });

  it('rejects an invalid body with 400 and field errors', async () => {
    const res = await request(t.server)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', role: 'admin' });
    expect(res.status).toBe(400);
    const problem = problemDetailsSchema.parse(res.body);
    expect(problem.code).toBe('VALIDATION_FAILED');
    expect(problem.requestId).toBeTruthy();
    expect(problem.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'email', message: 'invalid_email' }),
        expect.objectContaining({ path: 'password', message: 'password_too_short' }),
        expect.objectContaining({ code: 'unrecognized_keys' }),
      ]),
    );
  });

  it('rejects malformed JSON with a problem+json 400', async () => {
    const res = await request(t.server)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(problemDetailsSchema.parse(res.body).code).toBe('BAD_REQUEST');
  });

  it('returns 409 EMAIL_TAKEN for a duplicate email', async () => {
    const { email } = await register();
    const res = await request(t.server)
      .post('/api/v1/auth/register')
      .send({ email, password: PASSWORD });
    expect(res.status).toBe(409);
    expect(problemOf(res).code).toBe('EMAIL_TAKEN');
  });

  it('requires a session for protected routes', async () => {
    const res = await request(t.server).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(problemOf(res).code).toBe('UNAUTHENTICATED');
    const forged = await request(t.server)
      .get('/api/v1/auth/me')
      .set('Cookie', 'jj_session=forged-token');
    expect(forged.status).toBe(401);
  });

  it('rejects unsafe requests from a foreign Origin', async () => {
    const { agent } = await register();
    const res = await agent.post('/api/v1/auth/logout').set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
    expect(problemOf(res).code).toBe('ORIGIN_NOT_ALLOWED');
    expect((await agent.get('/api/v1/auth/me')).status).toBe(200);
  });

  describe('sessions', () => {
    it('lists own sessions and revokes another own session', async () => {
      const { agent, email } = await register();
      const second = request.agent(t.server);
      await second.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);

      const list = sessionsResponseSchema.parse((await agent.get('/api/v1/auth/sessions')).body);
      expect(list.sessions).toHaveLength(2);
      const other = list.sessions.find((s) => !s.current);
      expect(other).toBeDefined();

      await agent
        .delete(`/api/v1/auth/sessions/${String(other?.id)}`)
        .set('Origin', WEB_ORIGIN)
        .expect(204);
      expect((await second.get('/api/v1/auth/me')).status).toBe(401);
      expect((await agent.get('/api/v1/auth/me')).status).toBe(200);
    });

    it("user B cannot list or revoke user A's session (IDOR)", async () => {
      const a = await register(uniqueEmail('alice'));
      const b = await register(uniqueEmail('bob'));
      const aSessions = sessionsResponseSchema.parse(
        (await a.agent.get('/api/v1/auth/sessions')).body,
      );
      const aSessionId = aSessions.sessions[0]?.id;
      expect(aSessionId).toBeDefined();

      const bSessions = sessionsResponseSchema.parse(
        (await b.agent.get('/api/v1/auth/sessions')).body,
      );
      expect(bSessions.sessions.map((s) => s.id)).not.toContain(aSessionId);

      const res = await b.agent
        .delete(`/api/v1/auth/sessions/${String(aSessionId)}`)
        .set('Origin', WEB_ORIGIN);
      expect(res.status).toBe(404);
      expect(problemOf(res).code).toBe('NOT_FOUND');
      expect((await a.agent.get('/api/v1/auth/me')).status).toBe(200);
    });

    it('validates the session id parameter', async () => {
      const { agent } = await register();
      const res = await agent.delete('/api/v1/auth/sessions/not-a-uuid').set('Origin', WEB_ORIGIN);
      expect(res.status).toBe(400);
      expect(problemOf(res).code).toBe('VALIDATION_FAILED');
    });
  });
});

describe('auth rate limiting (integration)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({ THROTTLE_AUTH_LIMIT: '2' });
  });
  afterAll(async () => {
    await t.close();
  });

  it('returns 429 RATE_LIMITED after the auth limit is exceeded', async () => {
    const attempt = () =>
      request(t.server)
        .post('/api/v1/auth/login')
        .send({ email: uniqueEmail('throttle'), password: 'whatever-123' });
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    const limited = await attempt();
    expect(limited.status).toBe(429);
    expect(problemOf(limited).code).toBe('RATE_LIMITED');
    // Non-auth routes keep their own (higher) limit.
    expect((await request(t.server).get('/api/v1/health')).status).toBe(200);
  });
});

describe('per-account-and-IP login throttling (integration)', () => {
  let t: TestApp;

  beforeAll(async () => {
    // TRUST_PROXY=true stands in for a trusted front proxy that sets X-Forwarded-For.
    t = await createTestApp({ THROTTLE_ACCOUNT_IP_LIMIT: '2', TRUST_PROXY: 'true' });
  });
  afterAll(async () => {
    await t.close();
  });

  const login = (email: string, password: string, ip: string) =>
    request(t.server)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password });

  it('limits repeated attempts for one email from one IP', async () => {
    const email = uniqueEmail('target');
    const attacker = '203.0.113.10';
    expect((await login(email, 'guess-123456', attacker)).status).toBe(401);
    expect((await login(email.toUpperCase(), 'guess-123456', attacker)).status).toBe(401);
    const limited = await login(` ${email} `, 'guess-123456', attacker);
    expect(limited.status).toBe(429);
    expect(problemOf(limited).code).toBe('RATE_LIMITED');

    // The same IP is not blocked for other accounts.
    expect((await login(uniqueEmail('other'), 'guess-123456', attacker)).status).toBe(401);
  });

  it('lets the owner sign in from another IP while their email is being hammered', async () => {
    const email = uniqueEmail('owner');
    const password = 'owner-password-123';
    await request(t.server)
      .post('/api/v1/auth/register')
      .set('X-Forwarded-For', '198.51.100.1')
      .send({ email, password })
      .expect(201);

    const attacker = '203.0.113.20';
    for (let i = 0; i < 2; i += 1) {
      expect((await login(email, 'wrong-password', attacker)).status).toBe(401);
    }
    expect((await login(email, 'wrong-password', attacker)).status).toBe(429);

    const owner = await login(email, password, '198.51.100.7');
    expect(owner.status).toBe(200);
    expect(authResponseSchema.parse(owner.body).user.email).toBe(email);
  });
});

describe('spoofed X-Forwarded-For without a trusted proxy (integration)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({
      TRUST_PROXY: 'false',
      THROTTLE_AUTH_LIMIT: '2',
      THROTTLE_ACCOUNT_IP_LIMIT: '2',
    });
  });
  afterAll(async () => {
    await t.close();
  });

  const loginAs = (email: string, spoofedIp: string) =>
    request(t.server)
      .post('/api/v1/auth/login')
      .set('X-Forwarded-For', spoofedIp)
      .send({ email, password: 'guess-123456' });

  it('ignores the header: different spoofed IPs share one per-IP bucket', async () => {
    expect((await loginAs(uniqueEmail('a'), '198.51.100.1')).status).toBe(401);
    expect((await loginAs(uniqueEmail('b'), '198.51.100.2')).status).toBe(401);
    const limited = await loginAs(uniqueEmail('c'), '198.51.100.3');
    expect(limited.status).toBe(429);
    expect(problemOf(limited).code).toBe('RATE_LIMITED');
  });
});
