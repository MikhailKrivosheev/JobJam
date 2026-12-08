import type { VacancyListItem, VacancyPage } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { patchVacancyPages } from './page-cache';

const none = { saved: false, ignored: false, interesting: false };
const item = (id: string): VacancyListItem => ({
  id,
  title: id,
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
const page = (ids: string[]): VacancyPage => ({
  items: ids.map(item),
  nextCursor: null,
  total: 3,
  counts: { all: 3, saved: 0, ignored: 0 },
});
const data = { pages: [page(['a', 'b']), page(['c'])], pageParams: [undefined, '2'] };

describe('patchVacancyPages', () => {
  it('updates marks of a card that stays in the tab', () => {
    const next = patchVacancyPages(data, 'all', 'b', none, { ...none, saved: true });
    expect(next.pages[0]?.items[1]?.userState.saved).toBe(true);
    expect(next.pages[0]?.items).toHaveLength(2);
    expect(next.pages[1]?.items).toBe(data.pages[1]?.items);
    expect(next.pages.map((p) => p.counts.saved)).toEqual([1, 1]);
  });

  it('removes a card that leaves the tab', () => {
    const ignored = patchVacancyPages(data, 'all', 'c', none, { ...none, ignored: true });
    expect(ignored.pages[1]?.items).toHaveLength(0);
    expect(ignored.pages.map((p) => p.total)).toEqual([2, 2]);
    expect(ignored.pages[0]?.counts).toEqual({ all: 2, saved: 0, ignored: 1 });
    const saved = { ...none, saved: true };
    const unsaved = patchVacancyPages(data, 'saved', 'a', saved, none);
    expect(unsaved.pages[0]?.items.map((v) => v.id)).toEqual(['b']);
  });

  it('leaves lists that do not contain the vacancy alone', () => {
    expect(patchVacancyPages(data, 'all', 'zzz', none, { ...none, saved: true })).toBe(data);
  });
});
