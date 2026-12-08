// Reference job sources seeded in development; keys must be in @jobjam/shared SOURCE_KEYS.
export const JOB_SOURCES = [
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
