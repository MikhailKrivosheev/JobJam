import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { loadConfig } from './config/env.js';
import { WorkerModule } from './worker.module.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const app = await NestFactory.createApplicationContext(WorkerModule.forRoot(config), {
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));
  // SIGTERM/SIGINT → onApplicationShutdown hooks: workers drain, then queues, Redis and DB close.
  app.enableShutdownHooks();
  await app.init();
  app.get(Logger).log(`Worker started (queue prefix "${config.QUEUE_PREFIX}")`);
}

await bootstrap();
