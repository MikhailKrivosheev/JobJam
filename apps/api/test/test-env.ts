import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT_ENV = fileURLToPath(new URL('../../../.env', import.meta.url));

export function resolveTestEnv(): Record<string, string> {
  if (existsSync(ROOT_ENV)) process.loadEnvFile(ROOT_ENV);
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  if (!testDatabaseUrl) {
    throw new Error('TEST_DATABASE_URL is not set (see .env.example); integration tests need it.');
  }
  // Tests truncate tables, so refuse anything that does not look like a dedicated test database.
  if (!new URL(testDatabaseUrl).pathname.includes('test')) {
    throw new Error('TEST_DATABASE_URL must point to a database whose name contains "test".');
  }
  return {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    DATABASE_URL: testDatabaseUrl,
    REDIS_URL: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
    QUEUE_PREFIX: 'jobjam-test',
    WEB_ORIGINS: 'http://localhost:3000',
    TRUST_PROXY: 'false',
    SESSION_COOKIE_SECURE: 'false',
    THROTTLE_DEFAULT_LIMIT: '10000',
    THROTTLE_AUTH_LIMIT: '10000',
    THROTTLE_ACCOUNT_IP_LIMIT: '10000',
  };
}
