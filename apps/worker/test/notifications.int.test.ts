import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { INestApplicationContext } from '@nestjs/common';
import { PrismaClient } from '@jobjam/database';
import { QUEUE_NAMES } from '@jobjam/shared';
import { QueueEvents } from 'bullmq';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config/env.js';
import { QueueRegistry } from '../src/queues/queue-registry.js';
import { WorkerModule } from '../src/worker.module.js';

describe('notifications worker (integration)', () => {
  let app: INestApplicationContext;
  let prisma: PrismaClient;
  let queues: QueueRegistry;
  let events: QueueEvents;
  let userId: string;

  beforeAll(async () => {
    // Unique prefix per run so stale jobs from earlier runs never interfere.
    const config = loadConfig({ ...process.env, QUEUE_PREFIX: `jobjam-test-${Date.now()}` });
    app = await NestFactory.createApplicationContext(WorkerModule.forRoot(config), {
      logger: false,
    });
    await app.init();
    prisma = app.get(PrismaClient);
    queues = app.get(QueueRegistry);
    events = new QueueEvents(QUEUE_NAMES.notifications, {
      connection: queues.connection.duplicate(),
      prefix: config.QUEUE_PREFIX,
    });
    await events.waitUntilReady();
    const user = await prisma.user.create({
      data: { email: `worker.${Date.now()}@example.com`, passwordHash: null },
    });
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: userId } });
    await Promise.all(
      Object.values(QUEUE_NAMES).map((name) => queues.get(name).obliterate({ force: true })),
    );
    await events.close();
    await app.close();
  });

  it('registers every queue with the default job options', () => {
    for (const name of Object.values(QUEUE_NAMES)) {
      const queue = queues.get(name);
      expect(queue.name).toBe(name);
      expect(queue.defaultJobOptions).toMatchObject({
        attempts: 5,
        backoff: { type: 'exponential' },
        removeOnFail: { age: 30 * 24 * 60 * 60 },
      });
    }
  });

  it('processes a notification job end-to-end into the database', async () => {
    const jobId = await queues.enqueue(QUEUE_NAMES.notifications, {
      userId,
      type: 'system',
      title: 'Welcome',
      body: 'Worker smoke test',
    });
    const job = await queues.get(QUEUE_NAMES.notifications).getJob(String(jobId));
    const result: unknown = await job?.waitUntilFinished(events, 10_000);

    expect(result).toMatchObject({ notificationId: expect.any(String) as string });
    const stored = await prisma.notification.findMany({ where: { userId } });
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ type: 'system', title: 'Welcome' });
  });

  it('fails invalid payloads without retrying', async () => {
    const queue = queues.get(QUEUE_NAMES.notifications);
    const job = await queue.add('bad', { userId: 'not-a-uuid' });
    await expect(job.waitUntilFinished(events, 10_000)).rejects.toThrow(/Invalid payload/);
    const failed = await queue.getJob(String(job.id));
    expect(failed?.attemptsMade).toBe(1);
  });

  it('rejects invalid payloads at enqueue time', async () => {
    await expect(
      queues.enqueue(QUEUE_NAMES.notifications, {
        userId,
        type: 'system',
        title: '',
        body: 'x',
      }),
    ).rejects.toThrow();
  });
});
