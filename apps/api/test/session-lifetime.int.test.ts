import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestApp,
  problemOf,
  resetDatabase,
  type TestApp,
  uniqueEmail,
  WEB_ORIGIN,
} from './test-app.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const IDLE_DAYS = 30;
const MAX_DAYS = 90;

function cookieExpiry(setCookie: string[] | undefined): Date {
  const match = /Expires=([^;]+)/i.exec(String(setCookie?.[0]));
  if (!match?.[1]) throw new Error('Set-Cookie without Expires');
  return new Date(match[1]);
}

describe('session lifetime (integration)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp({
      SESSION_IDLE_DAYS: String(IDLE_DAYS),
      SESSION_MAX_LIFETIME_DAYS: String(MAX_DAYS),
    });
  });
  afterAll(async () => {
    await t.close();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
  });

  async function signIn() {
    const agent = request.agent(t.server);
    const res = await agent
      .post('/api/v1/auth/register')
      .set('Origin', WEB_ORIGIN)
      .send({ email: uniqueEmail('lifetime'), password: 'password-123' })
      .expect(201);
    const session = await t.prisma.session.findFirstOrThrow({
      where: { user: { email: (res.body as { user: { email: string } }).user.email } },
    });
    return { agent, res, session };
  }

  // Backdates the session as if it was created `createdDaysAgo` days ago.
  async function age(id: string, fields: { createdDaysAgo: number; lastSeenHoursAgo: number }) {
    const now = Date.now();
    const created = new Date(now - fields.createdDaysAgo * DAY_MS);
    const lastSeen = new Date(now - fields.lastSeenHoursAgo * 60 * 60 * 1000);
    await t.prisma.session.update({
      where: { id },
      data: {
        createdAt: created,
        lastSeenAt: lastSeen,
        expiresAt: new Date(lastSeen.getTime() + IDLE_DAYS * DAY_MS),
        absoluteExpiresAt: new Date(created.getTime() + MAX_DAYS * DAY_MS),
      },
    });
  }

  it('issues the cookie once, until the absolute session deadline', async () => {
    const { res, session } = await signIn();
    const expires = cookieExpiry(res.headers['set-cookie'] as string[] | undefined);
    // Cookie dates have second precision.
    expect(Math.abs(expires.getTime() - session.absoluteExpiresAt.getTime())).toBeLessThan(1000);
    expect(session.absoluteExpiresAt.getTime() - Date.now()).toBeGreaterThan(
      (MAX_DAYS - 1) * DAY_MS,
    );
    expect(session.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(IDLE_DAYS * DAY_MS);
  });

  it('keeps an active user signed in past the idle window without needing a new cookie', async () => {
    const { agent, session } = await signIn();
    // Signed in 45 days ago (> idle window), active 2 hours ago: the original cookie is still
    // in the browser (it lives until the absolute deadline) and must keep working.
    await age(session.id, { createdDaysAgo: 45, lastSeenHoursAgo: 2 });

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.headers['set-cookie']).toBeUndefined();

    const touched = await t.prisma.session.findUniqueOrThrow({ where: { id: session.id } });
    expect(touched.expiresAt.getTime()).toBeGreaterThan(Date.now() + (IDLE_DAYS - 1) * DAY_MS);
    expect(touched.expiresAt.getTime()).toBeLessThanOrEqual(touched.absoluteExpiresAt.getTime());
  });

  it('never slides the idle expiry past the absolute deadline', async () => {
    const { agent, session } = await signIn();
    await age(session.id, { createdDaysAgo: MAX_DAYS - 5, lastSeenHoursAgo: 2 });

    expect((await agent.get('/api/v1/auth/me')).status).toBe(200);
    const touched = await t.prisma.session.findUniqueOrThrow({ where: { id: session.id } });
    expect(touched.expiresAt.getTime()).toBe(touched.absoluteExpiresAt.getTime());
  });

  it('rejects a session after the absolute lifetime even if it was just used', async () => {
    const { agent, session } = await signIn();
    // Idle expiry is still in the future; only the absolute deadline has passed.
    await age(session.id, { createdDaysAgo: MAX_DAYS + 1, lastSeenHoursAgo: 0 });

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(401);
    expect(problemOf(me).code).toBe('UNAUTHENTICATED');
    expect(String(me.headers['set-cookie'])).toMatch(/jj_session=;.*Expires=Thu, 01 Jan 1970/);
  });

  it('rejects an idle-expired session and clears the cookie', async () => {
    const { agent, session } = await signIn();
    await t.prisma.session.update({
      where: { id: session.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(401);
    expect(String(me.headers['set-cookie'])).toMatch(/jj_session=;/);
  });
});
