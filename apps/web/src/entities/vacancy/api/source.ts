import type {
  VacancyDetails,
  VacancyListQuery,
  VacancyPage,
  VacancyUserState,
  VacancyUserStateUpdate,
} from '@jobjam/shared';
import { ApiError } from '@/shared/api/api-error';

export interface VacancyDataSource {
  list(query: VacancyListQuery): Promise<VacancyPage>;
  get(id: string): Promise<VacancyDetails>;
  updateUserState(id: string, update: VacancyUserStateUpdate): Promise<VacancyUserState>;
}

// Production until the vacancy API exists (Phase 3): nothing to show, so pages render empty states.
const emptySource: VacancyDataSource = {
  list: () =>
    Promise.resolve({
      items: [],
      nextCursor: null,
      total: 0,
      counts: { all: 0, saved: 0, ignored: 0 },
    }),
  get: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  updateUserState: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
};

let source: Promise<VacancyDataSource> | undefined;

export function getVacancySource(): Promise<VacancyDataSource> {
  // NODE_ENV is inlined at build time, so production bundles drop the fixtures chunk.
  source ??=
    process.env.NODE_ENV === 'production'
      ? Promise.resolve(emptySource)
      : import('@/shared/fixtures/sources').then((m) => m.fixtureVacancySource);
  return source;
}
