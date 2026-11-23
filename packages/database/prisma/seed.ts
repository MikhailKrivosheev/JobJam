// DEV-ONLY seed: creates a demo user and reference job sources (see seed-guard.ts).
import { hash } from '@node-rs/argon2';
import { ARGON2ID_PARAMS } from '@jobjam/shared';
import { createPrismaClient } from '../src/index.js';
import { assertDevSeedAllowed } from './seed-guard.js';

const DEV_USER_EMAIL = 'demo@jobjam.local';

const JOB_SOURCES = [
  {
    key: 'mock',
    name: 'Mock source (development)',
    capabilities: {
      search: true,
      getJob: true,
      apply: 'api',
      statusSync: true,
      requiresUserAuth: false,
    },
  },
  {
    key: 'hh',
    name: 'HeadHunter',
    capabilities: {
      search: true,
      getJob: true,
      apply: 'api',
      statusSync: true,
      requiresUserAuth: true,
    },
  },
] as const;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for seeding`);
  return value;
}

async function main(): Promise<void> {
  assertDevSeedAllowed(process.env);
  const password = requireEnv('SEED_USER_PASSWORD');
  const prisma = createPrismaClient(requireEnv('DATABASE_URL'));

  try {
    const passwordHash = await hash(password, ARGON2ID_PARAMS); // argon2id is the default
    const user = await prisma.user.upsert({
      where: { email: DEV_USER_EMAIL },
      update: { passwordHash },
      create: {
        email: DEV_USER_EMAIL,
        passwordHash,
        locale: 'ru',
        timezone: 'Europe/Moscow',
        profile: { create: { fullName: 'Demo User', headline: 'Frontend Developer' } },
        automationSettings: { create: {} },
        subscription: { create: {} },
      },
    });

    for (const source of JOB_SOURCES) {
      await prisma.jobSource.upsert({
        where: { key: source.key },
        update: { name: source.name, capabilities: source.capabilities },
        create: { ...source },
      });
    }

    console.info(`Seeded dev user ${user.email} and ${JOB_SOURCES.length} job sources.`);
  } finally {
    await prisma.$disconnect();
  }
}

await main();
