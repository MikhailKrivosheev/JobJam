import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { PrismaClient } from '@jobjam/database';
import { QUEUE_NAMES, queuePayloadSchemas } from '@jobjam/shared';
import { type Job, UnrecoverableError, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import { WORKER_CONFIG, type WorkerConfig } from '../config/env.js';
import { QueueRegistry } from '../queues/queue-registry.js';

export interface NotificationJobResult {
  notificationId: string;
}

// Phase 1 smoke-test processor: proves the queue → worker → DB path end-to-end.
export async function processNotification(
  prisma: PrismaClient,
  job: Pick<Job, 'data'>,
): Promise<NotificationJobResult> {
  const parsed = queuePayloadSchemas[QUEUE_NAMES.notifications].safeParse(job.data);
  // A malformed payload will never succeed, so retrying would only burn attempts.
  if (!parsed.success) throw new UnrecoverableError(`Invalid payload: ${parsed.error.message}`);
  const notification = await prisma.notification.create({ data: parsed.data });
  return { notificationId: notification.id };
}

@Injectable()
export class NotificationsProcessor implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(NotificationsProcessor.name);
  private worker: Worker<unknown, NotificationJobResult> | undefined;
  // BullMQ does not close connections it was given, so the worker's own one is tracked here.
  private connection: Redis | undefined;

  constructor(
    @Inject(PrismaClient) private readonly prisma: PrismaClient,
    @Inject(QueueRegistry) private readonly queues: QueueRegistry,
    @Inject(WORKER_CONFIG) private readonly config: WorkerConfig,
  ) {}

  onApplicationBootstrap(): void {
    this.connection = this.queues.connection.duplicate();
    this.worker = new Worker<unknown, NotificationJobResult>(
      QUEUE_NAMES.notifications,
      (job) => processNotification(this.prisma, job),
      {
        connection: this.connection,
        prefix: this.queues.prefix,
        concurrency: this.config.NOTIFICATIONS_CONCURRENCY,
      },
    );
    this.worker.on('completed', (job, result) => {
      this.logger.log({ jobId: job.id, ...result }, 'Notification job completed');
    });
    this.worker.on('failed', (job, error) => {
      this.logger.error({ jobId: job?.id, err: error }, 'Notification job failed');
    });
    this.worker.on('error', (error) => {
      this.logger.error({ err: error }, 'Notifications worker error');
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.worker?.close();
    if (this.connection && this.connection.status !== 'end') await this.connection.quit();
  }
}
