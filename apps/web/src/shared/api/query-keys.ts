import type { OverviewPeriod, VacancyListQuery } from '@jobjam/shared';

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
};
