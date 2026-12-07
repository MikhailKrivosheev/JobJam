import { type SourceKey, sourceKeySchema } from '@jobjam/shared';
import { z } from 'zod';
import {
  type ApplicationSort,
  applicationSortKeySchema,
  DEFAULT_APPLICATION_SORT,
} from '@/entities/application/model/sort';

export const APPLICATIONS_VIEWS = ['board', 'table'] as const;
export const applicationsViewSchema = z.enum(APPLICATIONS_VIEWS);
export type ApplicationsView = z.infer<typeof applicationsViewSchema>;

export interface ApplicationsUrlState {
  view: ApplicationsView;
  q: string;
  source: SourceKey | null;
  sort: ApplicationSort;
}

const MAX_QUERY = 200;
const directionSchema = z.enum(['asc', 'desc']);

/** Each parameter is checked on its own: one bad value falls back to its default only. */
export function parseApplicationsState(params: URLSearchParams): ApplicationsUrlState {
  const key = applicationSortKeySchema.safeParse(params.get('sort'));
  const dir = directionSchema.safeParse(params.get('dir'));
  return {
    view: applicationsViewSchema.safeParse(params.get('view')).data ?? 'board',
    q: (params.get('q') ?? '').trim().slice(0, MAX_QUERY),
    source: sourceKeySchema.safeParse(params.get('source')).data ?? null,
    sort: {
      key: key.data ?? DEFAULT_APPLICATION_SORT.key,
      dir: dir.data ?? (key.success ? 'asc' : DEFAULT_APPLICATION_SORT.dir),
    },
  };
}

/** Defaults are left out of the URL; unrelated parameters (`application`, `state`) are kept. */
export function writeApplicationsState(
  current: URLSearchParams,
  state: ApplicationsUrlState,
): URLSearchParams {
  const params = new URLSearchParams(current);
  const set = (name: string, value: string | null) => {
    if (value) params.set(name, value);
    else params.delete(name);
  };
  set('view', state.view === 'board' ? null : state.view);
  set('q', state.q || null);
  set('source', state.source);
  const isDefaultSort =
    state.sort.key === DEFAULT_APPLICATION_SORT.key &&
    state.sort.dir === DEFAULT_APPLICATION_SORT.dir;
  set('sort', isDefaultSort ? null : state.sort.key);
  set('dir', isDefaultSort ? null : state.sort.dir);
  return params;
}
