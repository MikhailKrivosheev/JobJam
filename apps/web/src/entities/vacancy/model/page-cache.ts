import {
  VACANCY_LIST_TABS,
  type VacancyListItem,
  type VacancyListTab,
  type VacancyPage,
  type VacancyTabCounts,
  type VacancyUserState,
} from '@jobjam/shared';

export interface VacancyPages {
  pages: VacancyPage[];
  pageParams: (string | undefined)[];
}

export function belongsToTab(state: VacancyUserState, tab: VacancyListTab): boolean {
  switch (tab) {
    case 'all':
      return !state.ignored;
    case 'saved':
      return state.saved && !state.ignored;
    case 'ignored':
      return state.ignored;
  }
}

function shiftCounts(
  counts: VacancyTabCounts,
  before: VacancyUserState,
  after: VacancyUserState,
): VacancyTabCounts {
  const next = { ...counts };
  for (const tab of VACANCY_LIST_TABS) {
    const delta = Number(belongsToTab(after, tab)) - Number(belongsToTab(before, tab));
    next[tab] = Math.max(0, next[tab] + delta);
  }
  return next;
}

/** Optimistic pages: marks applied, a card that left the tab removed, counts and totals shifted.
 * Only lists that contain the vacancy are touched: only there it surely matches the filters. */
export function patchVacancyPages(
  data: VacancyPages,
  tab: VacancyListTab,
  id: string,
  before: VacancyUserState,
  after: VacancyUserState,
): VacancyPages {
  if (!data.pages.some((page) => page.items.some((item) => item.id === id))) return data;
  const keep = belongsToTab(after, tab);
  return {
    ...data,
    pages: data.pages.map((page) => {
      const counts = shiftCounts(page.counts, before, after);
      const total = keep ? page.total : Math.max(0, page.total - 1);
      if (!page.items.some((item) => item.id === id)) return { ...page, counts, total };
      const items: VacancyListItem[] = keep
        ? page.items.map((item) => (item.id === id ? { ...item, userState: after } : item))
        : page.items.filter((item) => item.id !== id);
      return { ...page, items, counts, total };
    }),
  };
}
