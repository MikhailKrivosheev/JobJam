import type {
  ApplicationListQuery,
  AutomationLogKind,
  OverviewPeriod,
  VacancyListQuery,
} from '@jobjam/shared';

export const queryKeys = {
  profile: ['profile'] as const,
  sessions: ['auth', 'sessions'] as const,
  vacancies: {
    all: ['vacancies'] as const,
    lists: ['vacancies', 'list'] as const,
    list: (filters: Omit<VacancyListQuery, 'cursor' | 'limit'>) =>
      ['vacancies', 'list', filters] as const,
    recents: ['vacancies', 'recent'] as const,
    recent: (limit: number) => ['vacancies', 'recent', limit] as const,
    detail: (id: string) => ['vacancies', 'detail', id] as const,
  },
  overview: {
    stats: ['overview', 'stats'] as const,
    activity: (period: OverviewPeriod) => ['overview', 'activity', period] as const,
    sources: ['overview', 'sources'] as const,
    agent: ['overview', 'agent'] as const,
    automation: (limit: number) => ['overview', 'automation', limit] as const,
  },
  applications: {
    all: ['applications'] as const,
    lists: ['applications', 'list'] as const,
    list: (query: ApplicationListQuery) => ['applications', 'list', query] as const,
    detail: (id: string) => ['applications', 'detail', id] as const,
  },
  automation: {
    all: ['automation'] as const,
    settings: ['automation', 'settings'] as const,
    status: ['automation', 'status'] as const,
    logs: ['automation', 'log'] as const,
    log: (kinds: readonly AutomationLogKind[], limit: number) =>
      ['automation', 'log', kinds, limit] as const,
  },
  searchProfiles: {
    all: ['search-profiles'] as const,
  },
  integrations: {
    all: ['integrations'] as const,
  },
};
