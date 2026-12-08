import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LOG_REDACT } from '@jobjam/config/logging';
import { LoggerModule } from 'nestjs-pino';
import type { Options as PinoHttpOptions } from 'pino-http';
import pretty from 'pino-pretty';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { SessionGuard } from './auth/session.guard.js';
import { buildThrottlers } from './auth/throttling.js';
import { ProblemDetailsFilter } from './common/errors/problem-details.filter.js';
import { OriginGuard } from './common/guards/origin.guard.js';
import { assignRequestId } from './common/request-id.js';
import { ConfigModule } from './config/config.module.js';
import type { AppConfig } from './config/env.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './infra/prisma.module.js';
import { RedisModule } from './infra/redis.module.js';
import { UsersModule } from './users/users.module.js';

@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    const httpLogOptions: PinoHttpOptions = {
      level: config.LOG_LEVEL,
      genReqId: assignRequestId,
      serializers: {
        req: (req: { id: unknown; method: string; url: string; remoteAddress: string }) => ({
          id: req.id,
          method: req.method,
          url: req.url,
          remoteAddress: req.remoteAddress,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      redact: LOG_REDACT,
    };

    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot(config),
        LoggerModule.forRoot({
          // Synchronous pretty stream in dev: a transport thread loses the last lines on SIGTERM.
          pinoHttp:
            config.NODE_ENV === 'development'
              ? [httpLogOptions, pretty({ singleLine: true, sync: true })]
              : httpLogOptions,
        }),
        ThrottlerModule.forRoot({
          throttlers: buildThrottlers({
            defaultLimit: config.THROTTLE_DEFAULT_LIMIT,
            authLimit: config.THROTTLE_AUTH_LIMIT,
            accountIpLimit: config.THROTTLE_ACCOUNT_IP_LIMIT,
          }),
        }),
        PrismaModule,
        RedisModule,
        AuditModule,
        AuthModule,
        UsersModule,
      ],
      controllers: [HealthController],
      providers: [
        // Guard order matters: rate limit first, then CSRF origin check, then authentication.
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: SessionGuard },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    };
  }
}
