import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  QUEUE_PREFIX: z
    .string()
    .regex(/^[\w-]+$/)
    .default('jobjam'),
  NOTIFICATIONS_CONCURRENCY: z.coerce.number().int().min(1).max(100).default(5),
});

export type WorkerConfig = z.infer<typeof envSchema>;

export const WORKER_CONFIG = Symbol('WORKER_CONFIG');

export function loadConfig(source: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}
