import type { VacancyDetails, VacancyListItem, VacancyPage } from '@jobjam/shared';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { queryKeys } from '@/shared/api/query-keys';
import { DEFAULT_VACANCY_FILTERS } from '../model/list-params';
import { applyOptimistic, cachedUserState } from './cache';

const none = { saved: false, ignored: false, interesting: false };
const item = (n: number): VacancyListItem => ({
  id: `01938a10-0000-7000-8000-${String(n).padStart(12, '0')}`,
  title: `v${String(n)}`,
  company: { name: 'Acme', logoUrl: null },
  salary: null,
  location: null,
  workFormat: null,
  employmentType: null,
  seniority: null,
  skills: [],
  sources: [{ key: 'hh', url: 'https://hh.ru/vacancy/1', publishedAt: null }],
  discoveredAt: '2026-12-01T00:00:00.000Z',
  match: null,
  userState: none,
  applicationStatus: null,
});
const page = (items: VacancyListItem[]): VacancyPage => ({
  items,
  nextCursor: null,
  total: items.length,
  counts: { all: items.length, saved: 0, ignored: 0 },
});
const details = (base: VacancyListItem): VacancyDetails => ({
  ...base,
  company: { ...base.company, about: null, website: null, size: null, industry: null },
  description: '',
  requirements: [],
  responsibilities: [],
  conditions: [],
  languages: [],
  analysis: null,
});

// Review K1: a details entry cached before a list made the lookup crash on `page.items`.
function cacheWithDetailsBetweenLists() {
  const client = new QueryClient();
  const a = item(1);
  const b = { ...item(2), userState: { ...none, saved: true } };
  const infinite = (items: VacancyListItem[]) => ({
    pages: [page(items)],
    pageParams: [undefined],
  });
  client.setQueryData(queryKeys.vacancies.list(DEFAULT_VACANCY_FILTERS), infinite([a]));
  client.setQueryData(queryKeys.vacancies.detail(a.id), details(a));
  client.setQueryData(
    queryKeys.vacancies.list({ ...DEFAULT_VACANCY_FILTERS, q: 'x' }),
    infinite([b]),
  );
  client.setQueryData(queryKeys.vacancies.recent(5), page([a, b]));
  return { client, a, b };
}

describe('vacancy cache helpers', () => {
  it('finds a vacancy that is only in a list cached after an open details entry', () => {
    const { client, b } = cacheWithDetailsBetweenLists();
    expect(cachedUserState(client, b.id)).toEqual({ ...none, saved: true });
  });

  it('prefers the details entry and returns undefined for unknown ids', () => {
    const { client, a } = cacheWithDetailsBetweenLists();
    client.setQueryData<VacancyDetails>(queryKeys.vacancies.detail(a.id), (d) =>
      d ? { ...d, userState: { ...none, interesting: true } } : d,
    );
    expect(cachedUserState(client, a.id)?.interesting).toBe(true);
    expect(cachedUserState(client, item(99).id)).toBeUndefined();
  });

  it('applies an optimistic update without touching unrelated entries', () => {
    const { client, a, b } = cacheWithDetailsBetweenLists();
    expect(() => {
      applyOptimistic(client, b.id, b.userState, { ...none, ignored: true });
    }).not.toThrow();
    const recent = client.getQueryData<VacancyPage>(queryKeys.vacancies.recent(5));
    expect(recent?.items.map((v) => v.id)).toEqual([a.id]);
    expect(
      client.getQueryData<VacancyDetails>(queryKeys.vacancies.detail(a.id))?.userState,
    ).toEqual(none);
  });
});
