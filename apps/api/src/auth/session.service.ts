import { Inject, Injectable } from '@nestjs/common';
import { type Prisma, PrismaClient } from '@jobjam/database';
import type { SessionInfo } from '@jobjam/shared';
import type { CookieOptions, Response } from 'express';
import { APP_CONFIG, type AppConfig } from '../config/env.js';
import type { AuthContext, RequestMeta } from './auth-context.js';
import { generateSessionToken, hashSessionToken } from './session-token.js';

const DAY_MS = 24 * 60 * 60 * 1000;
// The sliding expiry is persisted at most this often to avoid a DB write on every request.
const TOUCH_INTERVAL_MS = 60 * 60 * 1000;

// Idle expiry slides only server-side; the cookie lives until absoluteExpiresAt and is never
// renewed, because Set-Cookie from Next's server-side (RSC) API calls never reaches the browser.
@Injectable()
export class SessionService {
  constructor(
    @Inject(PrismaClient) private readonly prisma: PrismaClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  get cookieName(): string {
    return this.config.SESSION_COOKIE_NAME;
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.SESSION_COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
    };
  }

  private idleDeadline(now: number, absoluteExpiresAt: Date): Date {
    return new Date(
      Math.min(now + this.config.SESSION_IDLE_DAYS * DAY_MS, absoluteExpiresAt.getTime()),
    );
  }

  async create(
    userId: string,
    meta: RequestMeta,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<{ token: string; cookieExpiresAt: Date }> {
    const token = generateSessionToken();
    const now = Date.now();
    const absoluteExpiresAt = new Date(now + this.config.SESSION_MAX_LIFETIME_DAYS * DAY_MS);
    await tx.session.create({
      data: {
        userId,
        tokenHash: hashSessionToken(token),
        userAgent: meta.userAgent?.slice(0, 512) ?? null,
        ip: meta.ip,
        expiresAt: this.idleDeadline(now, absoluteExpiresAt),
        absoluteExpiresAt,
      },
    });
    return { token, cookieExpiresAt: absoluteExpiresAt };
  }

  async authenticate(token: string): Promise<AuthContext | null> {
    const now = new Date();
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: { user: { include: { profile: { select: { fullName: true } } } } },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.absoluteExpiresAt <= now ||
      session.user.deletedAt
    ) {
      return null;
    }
    const { user } = session;
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.profile?.fullName ?? null,
        locale: user.locale,
        timezone: user.timezone,
        createdAt: user.createdAt,
      },
      session: {
        id: session.id,
        lastSeenAt: session.lastSeenAt,
        absoluteExpiresAt: session.absoluteExpiresAt,
      },
    };
  }

  async touch(session: AuthContext['session']): Promise<void> {
    const now = Date.now();
    if (now - session.lastSeenAt.getTime() < TOUCH_INTERVAL_MS) return;
    await this.prisma.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: {
        lastSeenAt: new Date(now),
        expiresAt: this.idleDeadline(now, session.absoluteExpiresAt),
      },
    });
  }

  async revoke(userId: string, sessionId: string): Promise<boolean> {
    const { count } = await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return count > 0;
  }

  async listActive(userId: string, currentSessionId: string): Promise<SessionInfo[]> {
    const now = new Date();
    const sessions = await this.prisma.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
        absoluteExpiresAt: { gt: now },
      },
      orderBy: { lastSeenAt: 'desc' },
    });
    return sessions.map((session) => ({
      id: session.id,
      createdAt: session.createdAt.toISOString(),
      lastSeenAt: session.lastSeenAt.toISOString(),
      expiresAt: session.expiresAt.toISOString(),
      userAgent: session.userAgent,
      ip: session.ip,
      current: session.id === currentSessionId,
    }));
  }

  setCookie(res: Response, token: string, expiresAt: Date): void {
    res.cookie(this.cookieName, token, { ...this.cookieOptions(), expires: expiresAt });
  }

  clearCookie(res: Response): void {
    res.clearCookie(this.cookieName, this.cookieOptions());
  }
}
