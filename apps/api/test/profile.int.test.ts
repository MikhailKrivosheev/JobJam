import { authResponseSchema, profileSchema } from '@jobjam/shared';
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

describe('profile (integration)', () => {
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

  async function signUp(name: string) {
    const agent = request.agent(t.server);
    const email = uniqueEmail(name);
    await agent
      .post('/api/v1/auth/register')
      .send({ email, password: 'password-123', name })
      .expect(201);
    return { agent, email };
  }

  it('returns and updates only the session user profile', async () => {
    const alice = await signUp('alice');
    const bob = await signUp('bob');

    const patch = await alice.agent
      .patch('/api/v1/me/profile')
      .set('Origin', WEB_ORIGIN)
      .send({ headline: 'Frontend Engineer', locale: 'en', timezone: 'Europe/Berlin' });
    expect(patch.status).toBe(200);
    const updated = profileSchema.parse(patch.body);
    expect(updated).toMatchObject({
      email: alice.email,
      name: 'alice',
      headline: 'Frontend Engineer',
      locale: 'en',
      timezone: 'Europe/Berlin',
    });

    const bobProfile = profileSchema.parse((await bob.agent.get('/api/v1/me/profile')).body);
    expect(bobProfile.email).toBe(bob.email);
    expect(bobProfile.headline).toBeNull();
    expect(bobProfile.locale).toBe('ru');

    const me = authResponseSchema.parse((await alice.agent.get('/api/v1/auth/me')).body);
    expect(me.user.locale).toBe('en');
  });

  it('rejects attempts to write foreign or unknown fields', async () => {
    const alice = await signUp('alice');
    const bob = await signUp('bob');
    const bobProfile = profileSchema.parse((await bob.agent.get('/api/v1/me/profile')).body);

    const res = await alice.agent
      .patch('/api/v1/me/profile')
      .send({ userId: bobProfile.userId, email: 'x@example.com', headline: 'hijack' });
    expect(res.status).toBe(400);
    expect(problemOf(res).code).toBe('VALIDATION_FAILED');

    const after = profileSchema.parse((await bob.agent.get('/api/v1/me/profile')).body);
    expect(after.headline).toBeNull();
  });

  it('validates timezone, locale and empty updates', async () => {
    const { agent } = await signUp('carol');
    const bad = await agent
      .patch('/api/v1/me/profile')
      .send({ timezone: 'Mars/Olympus', locale: 'de' });
    expect(bad.status).toBe(400);
    const paths = (problemOf(bad).errors ?? []).map((e) => e.path).sort();
    expect(paths).toEqual(['locale', 'timezone']);

    const empty = await agent.patch('/api/v1/me/profile').send({});
    expect(empty.status).toBe(400);
    expect(problemOf(empty).errors?.[0]?.message).toBe('empty_update');
  });

  it('requires authentication', async () => {
    expect((await request(t.server).get('/api/v1/me/profile')).status).toBe(401);
    expect(
      (await request(t.server).patch('/api/v1/me/profile').send({ headline: 'x' })).status,
    ).toBe(401);
  });
});
