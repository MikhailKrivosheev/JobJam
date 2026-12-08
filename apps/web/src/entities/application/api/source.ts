import type {
  ApplicationDetails,
  ApplicationList,
  ApplicationListQuery,
  ApplicationNoteInput,
  ApplicationStatusRevert,
  ApplicationStatusUpdate,
} from '@jobjam/shared';
import { ApiError } from '@/shared/api/api-error';

export interface ApplicationDataSource {
  list(query: ApplicationListQuery): Promise<ApplicationList>;
  get(id: string): Promise<ApplicationDetails>;
  changeStatus(id: string, update: ApplicationStatusUpdate): Promise<ApplicationDetails>;
  revertStatus(id: string, revert: ApplicationStatusRevert): Promise<ApplicationDetails>;
  addNote(id: string, input: ApplicationNoteInput): Promise<ApplicationDetails>;
}

// Production until the applications API exists (Phase 5): pages render empty states.
const emptySource: ApplicationDataSource = {
  list: () => Promise.resolve({ items: [] }),
  get: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  changeStatus: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  revertStatus: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  addNote: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
};

let source: Promise<ApplicationDataSource> | undefined;

export function getApplicationSource(): Promise<ApplicationDataSource> {
  // NODE_ENV is inlined at build time, so production bundles drop the fixtures chunk.
  source ??=
    process.env.NODE_ENV === 'production'
      ? Promise.resolve(emptySource)
      : import('@/shared/fixtures/sources').then((m) => m.fixtureApplicationSource);
  return source;
}
