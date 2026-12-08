import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaClient } from '@jobjam/database';
import { type ProblemDetails, problemDetailsSchema } from '@jobjam/shared';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadConfig } from '../src/config/env.js';

export const WEB_ORIGIN = 'http://localhost:3000';

export interface TestApp {
  app: NestExpressApplication;
  server: App;
  prisma: PrismaClient;
  close: () => Promise<void>;
}

export async function createTestApp(envOverrides: Record<string, string> = {}): Promise<TestApp> {
  const config = loadConfig({ ...process.env, ...envOverrides });
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(config), {
    logger: false,
  });
  configureApp(app, config);
  await app.init();
  return {
    app,
    server: app.getHttpServer() as App,
    prisma: app.get(PrismaClient),
    close: () => app.close(),
  };
}

/** Wipes user data between tests; reference tables (JobSource, Skill) are left alone. */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "User" CASCADE');
}

export function problemOf(res: { body: unknown }): ProblemDetails {
  return problemDetailsSchema.parse(res.body);
}

let counter = 0;
export function uniqueEmail(prefix = 'user'): string {
  counter += 1;
  return `${prefix}.${Date.now()}.${counter}@example.com`;
}
