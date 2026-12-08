const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

// The seed creates a known account: never in production, and only against a loopback host
// unless ALLOW_DEV_SEED=true explicitly says a remote database is a dev one.
export function assertDevSeedAllowed(env: NodeJS.ProcessEnv): void {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to run the dev seed with NODE_ENV=production');
  }
  const url = env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required for seeding');
  const { hostname } = new URL(url);
  if (!LOOPBACK_HOSTS.has(hostname) && env.ALLOW_DEV_SEED !== 'true') {
    throw new Error(
      `Refusing to seed non-local database host "${hostname}". Set ALLOW_DEV_SEED=true if it is a dev database.`,
    );
  }
}
