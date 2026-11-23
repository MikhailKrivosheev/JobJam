import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { isPrismaKnownError, PrismaClient, PrismaErrorCode } from '@jobjam/database';
import {
  type CurrentUser,
  DEFAULT_LOCALE,
  ErrorCode,
  type LoginRequest,
  type RegisterRequest,
} from '@jobjam/shared';
import { AuditService } from '../audit/audit.service.js';
import { AppException } from '../common/errors/app.exception.js';
import type { AuthContext, RequestMeta } from './auth-context.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';

export interface IssuedSession {
  user: CurrentUser;
  token: string;
  cookieExpiresAt: Date;
}

// Explicit field list: callers may pass full Prisma rows, which must never leak (e.g. passwordHash).
export function toCurrentUser(user: AuthContext['user']): CurrentUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    locale: user.locale,
    timezone: user.timezone,
    createdAt: user.createdAt.toISOString(),
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaClient) private readonly prisma: PrismaClient,
    @Inject(PasswordService) private readonly passwords: PasswordService,
    @Inject(SessionService) private readonly sessions: SessionService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async register(input: RegisterRequest, meta: RequestMeta): Promise<IssuedSession> {
    const passwordHash = await this.passwords.hash(input.password);
    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: input.email,
            passwordHash,
            locale: input.locale ?? DEFAULT_LOCALE,
            profile: { create: { fullName: input.name ?? null } },
            automationSettings: { create: {} },
            subscription: { create: {} },
          },
        });
        const session = await this.sessions.create(user.id, meta, tx);
        await this.audit.record({ action: 'auth.register', userId: user.id, meta }, tx);
        return {
          user: toCurrentUser({ ...user, name: input.name ?? null }),
          ...session,
        };
      });
    } catch (error) {
      if (isPrismaKnownError(error) && error.code === PrismaErrorCode.UniqueConstraint) {
        throw new AppException(HttpStatus.CONFLICT, ErrorCode.EmailTaken);
      }
      throw error;
    }
  }

  async login(input: LoginRequest, meta: RequestMeta): Promise<IssuedSession> {
    const user = await this.prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
      include: { profile: { select: { fullName: true } } },
    });
    const valid = user?.passwordHash
      ? await this.passwords.verify(user.passwordHash, input.password)
      : await this.passwords.verifyAgainstDummy(input.password);

    if (!user || !valid) {
      await this.audit.record({ action: 'auth.login_failed', userId: user?.id ?? null, meta });
      // Same response for unknown email and wrong password: no account enumeration.
      throw new AppException(HttpStatus.UNAUTHORIZED, ErrorCode.InvalidCredentials);
    }

    const session = await this.sessions.create(user.id, meta);
    await this.audit.record({ action: 'auth.login', userId: user.id, meta });
    return {
      user: toCurrentUser({ ...user, name: user.profile?.fullName ?? null }),
      ...session,
    };
  }

  async logout(auth: AuthContext, meta: RequestMeta): Promise<void> {
    await this.sessions.revoke(auth.user.id, auth.session.id);
    await this.audit.record({ action: 'auth.logout', userId: auth.user.id, meta });
  }

  async revokeSession(auth: AuthContext, sessionId: string, meta: RequestMeta): Promise<void> {
    const revoked = await this.sessions.revoke(auth.user.id, sessionId);
    if (!revoked) throw AppException.notFound();
    await this.audit.record({
      action: 'auth.session_revoked',
      userId: auth.user.id,
      meta,
      metadata: { sessionId },
    });
  }
}
