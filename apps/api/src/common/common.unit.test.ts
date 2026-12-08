import { HttpStatus, NotFoundException } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Prisma } from '@jobjam/database';
import { loginRequestSchema } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config/env.js';
import { AppException } from './errors/app.exception.js';
import { toProblem } from './errors/problem-details.filter.js';
import { ZodValidationPipe } from './validation/zod-validation.pipe.js';

function prismaError(code: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('db error', { code, clientVersion: 'test' });
}

describe('toProblem', () => {
  it('keeps AppException code, detail and field errors', () => {
    const errors = [{ path: 'email', code: 'invalid_format', message: 'invalid_email' }];
    expect(toProblem(AppException.validation(errors))).toEqual({
      status: 400,
      code: 'VALIDATION_FAILED',
      detail: 'Request validation failed',
      errors,
    });
  });

  it('maps framework and Prisma errors to stable codes', () => {
    expect(toProblem(new NotFoundException())).toEqual({ status: 404, code: 'NOT_FOUND' });
    expect(toProblem(new ThrottlerException())).toEqual({ status: 429, code: 'RATE_LIMITED' });
    expect(toProblem(prismaError('P2002'))).toEqual({ status: 409, code: 'CONFLICT' });
    expect(toProblem(prismaError('P2025'))).toEqual({ status: 404, code: 'NOT_FOUND' });
  });

  it('hides unknown errors behind a generic 500', () => {
    expect(toProblem(new Error('secret internals'))).toEqual({
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      code: 'INTERNAL_ERROR',
    });
    expect(toProblem(prismaError('P1001'))).toEqual({ status: 500, code: 'INTERNAL_ERROR' });
  });
});

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(loginRequestSchema);

  it('returns parsed (normalized) data', () => {
    expect(pipe.transform({ email: '  User@Example.COM ', password: 'x' })).toEqual({
      email: 'user@example.com',
      password: 'x',
    });
  });

  it('throws a validation AppException with field paths', () => {
    try {
      pipe.transform({ email: 'nope' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(AppException);
      const problem = toProblem(error);
      expect(problem.errors?.map((e) => e.path).sort()).toEqual(['email', 'password']);
    }
  });
});

describe('loadConfig', () => {
  const base = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    REDIS_URL: 'redis://localhost:6379',
    WEB_ORIGINS: 'http://localhost:3000/, https://app.example.com',
  };

  it('parses and normalizes valid env', () => {
    const config = loadConfig({ ...base, TRUST_PROXY: '1', NODE_ENV: 'production' });
    expect(config.WEB_ORIGINS).toEqual(['http://localhost:3000', 'https://app.example.com']);
    expect(config.TRUST_PROXY).toBe(1);
    expect(config.SESSION_COOKIE_SECURE).toBe(true);
    expect(config.API_PORT).toBe(4000);
  });

  it('refuses trust-all TRUST_PROXY in production but allows explicit hops', () => {
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', TRUST_PROXY: 'true' })).toThrow(
      /TRUST_PROXY/,
    );
    expect(loadConfig({ ...base, NODE_ENV: 'production', TRUST_PROXY: '1' }).TRUST_PROXY).toBe(1);
    expect(loadConfig({ ...base, TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(true);
  });

  it('refuses SESSION_COOKIE_SECURE=false in production', () => {
    expect(() =>
      loadConfig({ ...base, NODE_ENV: 'production', SESSION_COOKIE_SECURE: 'false' }),
    ).toThrow(/SESSION_COOKIE_SECURE/);
    expect(loadConfig({ ...base, SESSION_COOKIE_SECURE: 'false' }).SESSION_COOKIE_SECURE).toBe(
      false,
    );
  });

  it('requires the idle timeout to fit in the maximum session lifetime', () => {
    expect(() =>
      loadConfig({ ...base, SESSION_IDLE_DAYS: '60', SESSION_MAX_LIFETIME_DAYS: '30' }),
    ).toThrow(/SESSION_IDLE_DAYS/);
  });

  it('fails fast listing invalid variables', () => {
    expect(() => loadConfig({ ...base, DATABASE_URL: '', API_PORT: 'abc' })).toThrow(
      /DATABASE_URL[\s\S]*API_PORT|API_PORT[\s\S]*DATABASE_URL/,
    );
  });
});
