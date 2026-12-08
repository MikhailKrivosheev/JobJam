import { type VacancyListItem, vacancyListQuerySchema } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { InvalidCursorError, monthlyRub, queryVacancies } from './query-vacancies';

let seq = 0;
function vacancy(overrides: Partial<VacancyListItem> = {}): VacancyListItem {
  seq += 1;
  return {
    id: `01938a10-0000-7000-8000-${String(seq).padStart(12, '0')}`,
    title: 'Frontend Developer',
    company: { name: 'Acme', logoUrl: null },
    salary: null,
    location: null,
    workFormat: 'remote',
    employmentType: 'full_time',
    seniority: 'middle',
    skills: ['React'],
    sources: [{ key: 'hh', url: 'https://hh.ru/vacancy/1', publishedAt: null }],
    discoveredAt: `2026-12-01T${String(seq % 24).padStart(2, '0')}:00:00.000Z`,
    match: null,
    userState: { saved: false, ignored: false, interesting: false },
    applicationStatus: null,
    ...overrides,
  };
}

const q = (input: Parameters<typeof vacancyListQuerySchema.parse>[0]) =>
  vacancyListQuerySchema.parse(input);
const ids = (items: VacancyListItem[]) => items.map((item) => item.title);

describe('queryVacancies', () => {
  it('splits tabs and counts them for the same filters', () => {
    const items = [
      vacancy({ title: 'plain' }),
      vacancy({ title: 'saved', userState: { saved: true, ignored: false, interesting: false } }),
      vacancy({ title: 'hidden', userState: { saved: false, ignored: true, interesting: false } }),
    ];
    expect(ids(queryVacancies(items, q({})).items).sort()).toEqual(['plain', 'saved']);
    expect(ids(queryVacancies(items, q({ tab: 'saved' })).items)).toEqual(['saved']);
    expect(ids(queryVacancies(items, q({ tab: 'ignored' })).items)).toEqual(['hidden']);
    expect(queryVacancies(items, q({})).counts).toEqual({ all: 2, saved: 1, ignored: 1 });
    expect(queryVacancies(items, q({ q: 'hid' })).counts).toEqual({ all: 0, saved: 0, ignored: 1 });
  });

  it('searches title, company, location and skills with every word', () => {
    const items = [
      vacancy({ title: 'React Developer', company: { name: 'Яндекс', logoUrl: null } }),
      vacancy({ title: 'Go Developer', skills: ['Go', 'Docker'], location: 'Москва' }),
    ];
    expect(ids(queryVacancies(items, q({ q: 'яндекс' })).items)).toEqual(['React Developer']);
    expect(ids(queryVacancies(items, q({ q: 'developer москва' })).items)).toEqual([
      'Go Developer',
    ]);
    expect(queryVacancies(items, q({ q: 'docker  go' })).total).toBe(1);
  });

  it('applies source, format, employment, score and skill filters', () => {
    const items = [
      vacancy({
        title: 'a',
        workFormat: 'office',
        skills: ['React', 'TypeScript'],
        match: { overallScore: 90, recommendation: 'strong_match' },
      }),
      vacancy({
        title: 'b',
        employmentType: 'contract',
        sources: [{ key: 'habr', url: 'https://career.habr.com/vacancies/1', publishedAt: null }],
        match: { overallScore: 60, recommendation: 'possible_match' },
      }),
    ];
    expect(ids(queryVacancies(items, q({ sources: ['habr'] })).items)).toEqual(['b']);
    expect(ids(queryVacancies(items, q({ workFormats: ['office'] })).items)).toEqual(['a']);
    expect(ids(queryVacancies(items, q({ employmentTypes: ['contract'] })).items)).toEqual(['b']);
    expect(ids(queryVacancies(items, q({ minScore: 70 })).items)).toEqual(['a']);
    expect(ids(queryVacancies(items, q({ skills: ['typescript', 'react'] })).items)).toEqual(['a']);
    expect(queryVacancies(items, q({ skills: ['react', 'go'] })).total).toBe(0);
  });

  it('compares salaries across currencies and periods, skipping unknown ones', () => {
    const items = [
      vacancy({
        title: 'rub',
        salary: { min: 200_000, max: null, currency: 'RUB', period: 'month' },
      }),
      vacancy({ title: 'usd', salary: { min: 3000, max: 4000, currency: 'USD', period: 'month' } }),
      vacancy({
        title: 'eur-year',
        salary: { min: null, max: 60_000, currency: 'EUR', period: 'year' },
      }),
      vacancy({ title: 'none' }),
    ];
    // 4000 USD ≈ 360k RUB, 60k EUR a year ≈ 490k RUB a month.
    expect(ids(queryVacancies(items, q({ salaryMin: 400_000 })).items)).toEqual(['eur-year']);
    expect(
      ids(queryVacancies(items, q({ salaryMin: 2000, currency: 'USD' })).items).sort(),
    ).toEqual(['eur-year', 'rub', 'usd']);
    expect(ids(queryVacancies(items, q({ sort: 'salary' })).items)).toEqual([
      'eur-year',
      'usd',
      'rub',
      'none',
    ]);
    expect(monthlyRub({ min: 1000, max: null, currency: 'XXX', period: 'month' })).toBeNull();
  });

  it('sorts by relevance with unscored vacancies last, then newest first', () => {
    const items = [
      vacancy({
        title: 'old-80',
        discoveredAt: '2026-11-01T00:00:00.000Z',
        match: { overallScore: 80, recommendation: 'strong_match' },
      }),
      vacancy({ title: 'unscored', discoveredAt: '2026-12-02T00:00:00.000Z' }),
      vacancy({
        title: 'new-80',
        discoveredAt: '2026-11-30T00:00:00.000Z',
        match: { overallScore: 80, recommendation: 'strong_match' },
      }),
      vacancy({
        title: '95',
        discoveredAt: '2026-10-01T00:00:00.000Z',
        match: { overallScore: 95, recommendation: 'strong_match' },
      }),
    ];
    expect(ids(queryVacancies(items, q({})).items)).toEqual(['95', 'new-80', 'old-80', 'unscored']);
    expect(ids(queryVacancies(items, q({ sort: 'newest' })).items)).toEqual([
      'unscored',
      'new-80',
      'old-80',
      '95',
    ]);
  });

  it('paginates with a cursor until the end', () => {
    const items = Array.from({ length: 5 }, (_, i) => vacancy({ title: `v${String(i)}` }));
    const first = queryVacancies(items, q({ limit: 2, sort: 'newest' }));
    expect(first.items).toHaveLength(2);
    expect(first.total).toBe(5);
    expect(first.nextCursor).toBe('2');
    const last = queryVacancies(items, q({ limit: 2, sort: 'newest', cursor: '4' }));
    expect(last.items).toHaveLength(1);
    expect(last.nextCursor).toBeNull();
    const seen = [
      ...first.items,
      ...queryVacancies(items, q({ limit: 2, sort: 'newest', cursor: '2' })).items,
      ...last.items,
    ];
    expect(new Set(seen.map((item) => item.id)).size).toBe(5);
    expect(() => queryVacancies(items, q({ cursor: 'abc' }))).toThrow(InvalidCursorError);
  });
});
