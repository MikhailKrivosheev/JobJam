import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ThrottlerOptions } from '@nestjs/throttler';
import { AUTH_THROTTLE_KEY } from './decorators.js';

const MINUTE_MS = 60_000;
const ACCOUNT_WINDOW_MS = 15 * MINUTE_MS;
const reflector = new Reflector();

export function isAuthThrottled(context: ExecutionContext): boolean {
  return (
    reflector.getAllAndOverride<boolean | undefined>(AUTH_THROTTLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) === true
  );
}

// Reads the raw body: guards run before the validation pipe has normalized it.
export function accountKey(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('email' in body)) return null;
  const { email } = body;
  if (typeof email !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  return normalized.length > 0 && normalized.length <= 254 ? normalized : null;
}

function requestBody(context: ExecutionContext): unknown {
  return context.switchToHttp().getRequest<{ body?: unknown }>().body;
}

export interface ThrottleLimits {
  defaultLimit: number;
  authLimit: number;
  accountIpLimit: number;
}

// The account limit is keyed by email + IP on purpose: a cross-IP per-email lock would let anyone
// keep a victim locked out (DoS). Distributed brute force on one account is a known Phase 8 risk.
export function buildThrottlers(limits: ThrottleLimits): ThrottlerOptions[] {
  return [
    { name: 'default', ttl: MINUTE_MS, limit: limits.defaultLimit },
    {
      name: 'auth',
      ttl: MINUTE_MS,
      limit: limits.authLimit,
      skipIf: (context) => !isAuthThrottled(context),
    },
    {
      name: 'account-ip',
      ttl: ACCOUNT_WINDOW_MS,
      limit: limits.accountIpLimit,
      skipIf: (context) => !isAuthThrottled(context) || accountKey(requestBody(context)) === null,
      getTracker: (req) => `account-ip:${String(accountKey(req.body))}|${String(req.ip)}`,
    },
  ];
}
