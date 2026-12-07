'use client';

import {
  applyVacancyUserStateUpdate,
  VACANCY_PAGE_LIMIT,
  type VacancyUserStateUpdate,
} from '@jobjam/shared';
import {
  keepPreviousData,
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';
import type { VacancyFilters } from '../model/list-params';
import { applyOptimistic, cachedUserState } from './cache';
import { getVacancySource } from './source';

export function useVacancies(filters: VacancyFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.vacancies.list(filters),
    queryFn: async ({ pageParam }) =>
      (await getVacancySource()).list({
        ...filters,
        limit: VACANCY_PAGE_LIMIT.default,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // Keep the current cards on screen while a new filter combination loads.
    placeholderData: keepPreviousData,
  });
}

export function useRecentVacancies(limit: number) {
  return useQuery({
    queryKey: queryKeys.vacancies.recent(limit),
    queryFn: async () =>
      (await getVacancySource()).list({
        tab: 'all',
        sources: [],
        workFormats: [],
        employmentTypes: [],
        skills: [],
        sort: 'newest',
        limit,
      }),
  });
}

export function useVacancy(id: string | null) {
  return useQuery({
    queryKey: queryKeys.vacancies.detail(id ?? ''),
    queryFn: id === null ? skipToken : async () => (await getVacancySource()).get(id),
  });
}

/** Save / ignore / interesting for one vacancy, optimistic in every cached list and the details. */
export function useVacancyAction(id: string, { onFailed }: { onFailed?: () => void } = {}) {
  const client = useQueryClient();
  const { apiError } = useErrorText();
  return useMutation({
    // One scope per vacancy runs its marks in order, so a quick undo cannot finish before the action.
    scope: { id: `vacancy-marks:${id}` },
    mutationFn: async (update: VacancyUserStateUpdate) =>
      (await getVacancySource()).updateUserState(id, update),
    onMutate: async (update) => {
      await client.cancelQueries({ queryKey: queryKeys.vacancies.all });
      const snapshot = client.getQueriesData({ queryKey: queryKeys.vacancies.all });
      const current = cachedUserState(client, id);
      if (current) {
        applyOptimistic(client, id, current, applyVacancyUserStateUpdate(current, update));
      }
      return { snapshot };
    },
    onError: (error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data);
      toast.error(apiError(error));
      onFailed?.();
    },
    // Tab counts and list membership come from the source of truth;
    // saving adds or removes a card on the applications board.
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.vacancies.all }),
        client.invalidateQueries({ queryKey: queryKeys.applications.all }),
      ]),
  });
}
