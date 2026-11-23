import { Inject, Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import {
  ALL_QUEUE_NAMES,
  DEFAULT_JOB_OPTIONS,
  type QueueName,
  type QueuePayload,
  queuePayloadSchemas,
} from '@jobjam/shared';
import { type JobsOptions, Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { WORKER_CONFIG, type WorkerConfig } from '../config/env.js';

@Injectable()
export class QueueRegistry implements OnApplicationShutdown {
  private readonly logger = new Logger(QueueRegistry.name);
  readonly connection: Redis;
  private readonly queues: ReadonlyMap<QueueName, Queue>;

  constructor(@Inject(WORKER_CONFIG) private readonly config: WorkerConfig) {
    // BullMQ requires maxRetriesPerRequest: null so blocking commands survive reconnects.
    this.connection = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
    this.connection.on('error', (error: Error) => {
      this.logger.warn({ err: error }, 'Redis connection error');
    });
    this.queues = new Map(
      ALL_QUEUE_NAMES.map((name) => [
        name,
        new Queue(name, {
          connection: this.connection,
          prefix: config.QUEUE_PREFIX,
          defaultJobOptions: DEFAULT_JOB_OPTIONS,
        }),
      ]),
    );
  }

  get prefix(): string {
    return this.config.QUEUE_PREFIX;
  }

  get(name: QueueName): Queue {
    const queue = this.queues.get(name);
    if (!queue) throw new Error(`Unknown queue: ${name}`);
    return queue;
  }

  async enqueue<Q extends QueueName>(
    name: Q,
    payload: QueuePayload<Q>,
    options?: JobsOptions,
  ): Promise<string | undefined> {
    const data: unknown = queuePayloadSchemas[name].parse(payload);
    const job = await this.get(name).add(name, data, options);
    return job.id;
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all([...this.queues.values()].map((queue) => queue.close()));
    if (this.connection.status !== 'end') await this.connection.quit();
  }
}
