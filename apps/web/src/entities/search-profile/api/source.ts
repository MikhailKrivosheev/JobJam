import type { SearchProfile, SearchProfileInput, SearchProfileUpdate } from '@jobjam/shared';
import { ApiError } from '@/shared/api/api-error';

export interface SearchProfileDataSource {
  list(): Promise<SearchProfile[]>;
  create(input: SearchProfileInput): Promise<SearchProfile>;
  update(id: string, update: SearchProfileUpdate): Promise<SearchProfile>;
  remove(id: string): Promise<void>;
}

// Production until the search profiles API exists (Phase 3): an empty list.
const emptySource: SearchProfileDataSource = {
  list: () => Promise.resolve([]),
  create: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  update: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  remove: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
};

let source: Promise<SearchProfileDataSource> | undefined;

export function getSearchProfileSource(): Promise<SearchProfileDataSource> {
  // NODE_ENV is inlined at build time, so production bundles drop the fixtures chunk.
  source ??=
    process.env.NODE_ENV === 'production'
      ? Promise.resolve(emptySource)
      : import('@/shared/fixtures/sources').then((m) => m.fixtureSearchProfileSource);
  return source;
}
