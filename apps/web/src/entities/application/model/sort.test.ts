import { describe, expect, it } from 'vitest';
import { sortApplications } from './sort';
import { testItem } from './test-items.test-utils';

const ids = (items: { id: string }[]) => items.map((i) => i.id.slice(-1));

describe('sortApplications', () => {
  const items = [
    testItem(1, { title: 'Бэкенд', matchScore: 70, appliedAt: '2026-12-02T00:00:00.000Z' }),
    testItem(2, { title: 'Frontend', matchScore: null, appliedAt: null }),
    testItem(3, { title: 'android', matchScore: 92, appliedAt: '2026-11-30T00:00:00.000Z' }),
  ];

  it('sorts numbers both ways and keeps empty values last', () => {
    expect(ids(sortApplications(items, { key: 'match', dir: 'desc' }, 'ru'))).toEqual([
      '3',
      '1',
      '2',
    ]);
    expect(ids(sortApplications(items, { key: 'match', dir: 'asc' }, 'ru'))).toEqual([
      '1',
      '3',
      '2',
    ]);
  });

  it('sorts dates and text with the locale collation', () => {
    expect(ids(sortApplications(items, { key: 'appliedAt', dir: 'asc' }, 'ru'))).toEqual([
      '3',
      '1',
      '2',
    ]);
    // Case-insensitive, Latin before Cyrillic in both locales.
    expect(ids(sortApplications(items, { key: 'position', dir: 'asc' }, 'en'))).toEqual([
      '3',
      '2',
      '1',
    ]);
  });

  it('sorts statuses in pipeline order, not alphabetically', () => {
    const byStatus = [
      testItem(1, { status: 'offer' }),
      testItem(2, { status: 'discovered' }),
      testItem(3, { status: 'interview' }),
    ];
    expect(ids(sortApplications(byStatus, { key: 'status', dir: 'asc' }, 'en'))).toEqual([
      '2',
      '3',
      '1',
    ]);
  });

  it('is stable for equal values and does not mutate the input', () => {
    const same = [testItem(2), testItem(1), testItem(3)];
    const sorted = sortApplications(same, { key: 'lastActivity', dir: 'desc' }, 'en');
    expect(ids(sorted)).toEqual(['1', '2', '3']);
    expect(ids(same)).toEqual(['2', '1', '3']);
  });

  it('sorts sources by the shown name, not by the key', () => {
    const bySource = [testItem(1, { source: 'hh' }), testItem(2, { source: 'habr' })];
    const names = { hh: 'HeadHunter', habr: 'Хабр Карьера' } as const;
    const sorted = sortApplications(bySource, { key: 'source', dir: 'asc' }, 'en', (key) =>
      key === 'hh' || key === 'habr' ? names[key] : key,
    );
    expect(ids(sorted)).toEqual(['1', '2']);
    expect(ids(sortApplications(bySource, { key: 'source', dir: 'asc' }, 'en'))).toEqual([
      '2',
      '1',
    ]);
  });
});
