import { describe, expect, it } from 'vitest';
import { assertDevSeedAllowed } from '../prisma/seed-guard.js';

const LOCAL = 'postgresql://u:p@127.0.0.1:5432/jobjam';
const REMOTE = 'postgresql://u:p@db.example.com:5432/jobjam';

describe('assertDevSeedAllowed', () => {
  it('allows a loopback database in development', () => {
    expect(() => {
      assertDevSeedAllowed({ DATABASE_URL: LOCAL });
    }).not.toThrow();
    expect(() => {
      assertDevSeedAllowed({ DATABASE_URL: 'postgresql://u:p@localhost/jobjam' });
    }).not.toThrow();
  });

  it('refuses production even for a local database', () => {
    expect(() => {
      assertDevSeedAllowed({ DATABASE_URL: LOCAL, NODE_ENV: 'production', ALLOW_DEV_SEED: 'true' });
    }).toThrow(/production/);
  });

  it('refuses a non-local host unless explicitly allowed', () => {
    expect(() => {
      assertDevSeedAllowed({ DATABASE_URL: REMOTE });
    }).toThrow(/non-local/);
    expect(() => {
      assertDevSeedAllowed({ DATABASE_URL: REMOTE, ALLOW_DEV_SEED: 'true' });
    }).not.toThrow();
  });
});
