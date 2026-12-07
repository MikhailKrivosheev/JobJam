import {
  type VacancyDetails,
  type VacancyListTab,
  vacancyListTabSchema,
  type VacancyPage,
  type VacancyUserState,
} from '@jobjam/shared';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { belongsToTab, patchVacancyPages, type VacancyPages } from '../model/page-cache';

function tabOfListKey(key: QueryKey): VacancyListTab {
  const filters = key[2];
  if (typeof filters === 'object' && filters !== null && 'tab' in filters) {
    const tab = vacancyListTabSchema.safeParse(filters.tab);
    if (tab.success) return tab.data;
  }
  return 'all';
}

/** Marks of a vacancy as currently cached: details first, then lists and the recent widget. */
export function cachedUserState(client: QueryClient, id: string): VacancyUserState | undefined {
  const detail = client.getQueryData<VacancyDetails>(queryKeys.vacancies.detail(id));
  if (detail) return detail.userState;
  const pages = [
    ...client
      .getQueriesData<VacancyPages>({ queryKey: queryKeys.vacancies.lists })
      .flatMap(([, data]) => data?.pages ?? []),
    ...client
      .getQueriesData<VacancyPage>({ queryKey: queryKeys.vacancies.recents })
      .flatMap(([, data]) => (data ? [data] : [])),
  ];
  return pages.flatMap((page) => page.items).find((item) => item.id === id)?.userState;
}

export function applyOptimistic(
  client: QueryClient,
  id: string,
  before: VacancyUserState,
  userState: VacancyUserState,
) {
  for (const [key, data] of client.getQueriesData<VacancyPages>({
    queryKey: queryKeys.vacancies.lists,
  })) {
    if (data) {
      client.setQueryData(key, patchVacancyPages(data, tabOfListKey(key), id, before, userState));
    }
  }
  client.setQueriesData<VacancyPage>({ queryKey: queryKeys.vacancies.recents }, (page) =>
    page
      ? {
          ...page,
          items: belongsToTab(userState, 'all')
            ? page.items.map((item) => (item.id === id ? { ...item, userState } : item))
            : page.items.filter((item) => item.id !== id),
        }
      : page,
  );
  client.setQueryData<VacancyDetails>(queryKeys.vacancies.detail(id), (details) =>
    details ? { ...details, userState } : details,
  );
}
