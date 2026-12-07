import { describe, expect, it } from 'vitest';
import {
  clearPanelFilters,
  countActiveFilters,
  DEFAULT_VACANCY_FILTERS,
  parseVacancyFilters,
  writeVacancyFilters,
} from './list-params';

describe('vacancy filters in the URL', () => {
  it('uses defaults for an empty or invalid URL', () => {
    expect(parseVacancyFilters(new URLSearchParams())).toEqual(DEFAULT_VACANCY_FILTERS);
    expect(
      parseVacancyFilters(new URLSearchParams('tab=archive&sort=random&score=500&salary=-1')),
    ).toEqual(DEFAULT_VACANCY_FILTERS);
  });

  it('keeps valid values and drops invalid ones independently', () => {
    const filters = parseVacancyFilters(
      new URLSearchParams(
        'tab=saved&q=%20react%20&source=hh,linkedin,hh&format=remote&salary=200000&currency=RUB&score=70&skills=React,,TypeScript&sort=newest',
      ),
    );
    expect(filters).toEqual({
      tab: 'saved',
      q: 'react',
      sources: ['hh'],
      workFormats: ['remote'],
      employmentTypes: [],
      salaryMin: 200_000,
      currency: 'RUB',
      minScore: 70,
      skills: ['React', 'TypeScript'],
      sort: 'newest',
    });
    expect(countActiveFilters(filters)).toBe(5);
  });

  it('round-trips and keeps unrelated params', () => {
    const filters = {
      ...DEFAULT_VACANCY_FILTERS,
      q: 'go',
      sources: ['habr' as const],
      salaryMin: 3000,
      currency: 'USD',
    };
    const params = writeVacancyFilters(
      new URLSearchParams('vacancy=1&state=empty&tab=saved'),
      filters,
    );
    expect(params.get('vacancy')).toBe('1');
    expect(params.get('state')).toBe('empty');
    expect(params.has('tab')).toBe(false);
    expect(parseVacancyFilters(params)).toEqual(filters);
  });

  it('clears only the panel filters', () => {
    const filters = { ...DEFAULT_VACANCY_FILTERS, tab: 'saved' as const, q: 'x', minScore: 60 };
    expect(clearPanelFilters(filters)).toEqual({
      ...DEFAULT_VACANCY_FILTERS,
      tab: 'saved',
      q: 'x',
    });
  });
});
