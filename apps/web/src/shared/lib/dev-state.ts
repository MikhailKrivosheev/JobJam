export const DEV_STATES = ['loading', 'empty', 'error'] as const;
export type DevState = (typeof DEV_STATES)[number];

export function parseDevState(value: string | null): DevState | null {
  return DEV_STATES.find((state) => state === value) ?? null;
}

export type WidgetState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'empty'; data: T | undefined }
  | { status: 'ready'; data: T };

interface QueryLike<T> {
  data: T | undefined;
  isError: boolean;
}

/** One place that decides what a data widget shows; `forced` is the dev-only `?state=` switch. */
export function resolveWidgetState<T>(
  query: QueryLike<T>,
  isEmpty: (data: T) => boolean,
  forced: DevState | null = null,
): WidgetState<T> {
  if (forced === 'loading') return { status: 'loading' };
  if (forced === 'error') return { status: 'error' };
  if (forced === 'empty') return { status: 'empty', data: undefined };
  // Stale data beats an error from a background refetch.
  if (query.data !== undefined) {
    return isEmpty(query.data)
      ? { status: 'empty', data: query.data }
      : { status: 'ready', data: query.data };
  }
  return query.isError ? { status: 'error' } : { status: 'loading' };
}
