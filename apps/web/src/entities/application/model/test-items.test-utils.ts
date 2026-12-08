import type { ApplicationListItem } from '@jobjam/shared';

export function testItem(
  n: number,
  patch: Partial<Omit<ApplicationListItem, 'vacancy'>> & {
    title?: string;
    company?: string;
    source?: ApplicationListItem['vacancy']['source'];
  } = {},
): ApplicationListItem {
  const {
    title = `Role ${String(n)}`,
    company = `Company ${String(n)}`,
    source = 'hh',
    ...rest
  } = patch;
  const id = `01938a40-0000-7000-8000-${String(n).padStart(12, '0')}`;
  return {
    id,
    vacancy: {
      id: `01938a10-0000-7000-8000-${String(n).padStart(12, '0')}`,
      title,
      company: { name: company, logoUrl: null },
      salary: null,
      location: null,
      workFormat: null,
      source,
      url: 'https://hh.ru/vacancy/1',
    },
    status: 'applied',
    statusSource: 'manual',
    statusChangedAt: '2026-12-01T10:00:00.000Z',
    appliedAt: '2026-12-01T10:00:00.000Z',
    matchScore: 80,
    lastActivityAt: '2026-12-01T10:00:00.000Z',
    nextAction: null,
    ...rest,
  };
}
