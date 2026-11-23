import { z } from 'zod';

const originSchema = z.url().transform((value, ctx) => {
  const { origin } = new URL(value);
  if (origin === 'null') {
    ctx.addIssue({ code: 'custom', message: 'must be an http(s) origin' });
    return z.NEVER;
  }
  return origin;
});

// Express "trust proxy" accepts a boolean, a hop count or a list of addresses / presets.
const trustProxySchema = z.string().transform((value): boolean | number | string => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
});

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    API_HOST: z.string().min(1).default('127.0.0.1'),
    API_PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    DATABASE_URL: z.url(),
    REDIS_URL: z.url(),
    WEB_ORIGINS: z
      .string()
      .min(1)
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      )
      .pipe(z.array(originSchema).min(1)),
    TRUST_PROXY: trustProxySchema.default(false),
    SESSION_COOKIE_NAME: z
      .string()
      .regex(/^[\w-]+$/)
      .default('jj_session'),
    SESSION_IDLE_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    SESSION_MAX_LIFETIME_DAYS: z.coerce.number().int().min(1).max(365).default(90),
    SESSION_COOKIE_SECURE: z.stringbool().optional(),
    THROTTLE_DEFAULT_LIMIT: z.coerce.number().int().min(1).default(120),
    THROTTLE_AUTH_LIMIT: z.coerce.number().int().min(1).default(10),
    // Credential attempts per (normalized email + client IP) per 15 minutes.
    THROTTLE_ACCOUNT_IP_LIMIT: z.coerce.number().int().min(1).default(10),
  })
  .superRefine((env, ctx) => {
    if (env.SESSION_IDLE_DAYS > env.SESSION_MAX_LIFETIME_DAYS) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_IDLE_DAYS'],
        message: 'must not exceed SESSION_MAX_LIFETIME_DAYS',
      });
    }
    if (env.NODE_ENV === 'production' && env.TRUST_PROXY === true) {
      ctx.addIssue({
        code: 'custom',
        path: ['TRUST_PROXY'],
        message: 'must not be true in production (any client could spoof X-Forwarded-For)',
      });
    }
    if (env.NODE_ENV === 'production' && env.SESSION_COOKIE_SECURE === false) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_COOKIE_SECURE'],
        message: 'must not be false in production (session cookie would travel over HTTP)',
      });
    }
  })
  .transform((env) => ({
    ...env,
    SESSION_COOKIE_SECURE: env.SESSION_COOKIE_SECURE ?? env.NODE_ENV === 'production',
  }));

export type AppConfig = z.infer<typeof envSchema>;

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}
