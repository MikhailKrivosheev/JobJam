import {
  type DynamicModule,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { createPrismaClient, PrismaClient } from '@jobjam/database';
import { LoggerModule } from 'nestjs-pino';
import pretty from 'pino-pretty';
import { WORKER_CONFIG, type WorkerConfig } from './config/env.js';
import { workerLogOptions } from './logger-options.js';
import { NotificationsProcessor } from './processors/notifications.processor.js';
import { QueueRegistry } from './queues/queue-registry.js';

@Module({})
export class WorkerModule implements OnApplicationShutdown {
  constructor(@Inject(PrismaClient) private readonly prisma: PrismaClient) {}

  static forRoot(config: WorkerConfig): DynamicModule {
    return {
      module: WorkerModule,
      imports: [
        LoggerModule.forRoot({
          // Synchronous pretty stream in dev: a transport thread loses the last lines on SIGTERM.
          pinoHttp:
            config.NODE_ENV === 'development'
              ? [workerLogOptions(config), pretty({ singleLine: true, sync: true })]
              : workerLogOptions(config),
        }),
      ],
      providers: [
        { provide: WORKER_CONFIG, useValue: config },
        { provide: PrismaClient, useFactory: () => createPrismaClient(config.DATABASE_URL) },
        QueueRegistry,
        NotificationsProcessor,
      ],
      exports: [QueueRegistry],
    };
  }

  // Module hooks run after provider hooks, so workers are closed before the DB goes away.
  async onApplicationShutdown(signal?: string): Promise<void> {
    await this.prisma.$disconnect();
    new Logger(WorkerModule.name).log(`Worker stopped (${signal ?? 'close'})`);
  }
}
