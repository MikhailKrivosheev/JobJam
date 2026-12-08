import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolveTestEnv } from './test-env.js';

const DATABASE_PACKAGE_DIR = fileURLToPath(new URL('../../../packages/database', import.meta.url));

export default function setup(): void {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: DATABASE_PACKAGE_DIR,
    env: { ...process.env, ...resolveTestEnv() },
    stdio: 'pipe',
  });
}
