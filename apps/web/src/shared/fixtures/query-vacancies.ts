import type {
  Salary,
  VacancyListItem,
  VacancyListQuery,
  VacancyPage,
  VacancyTabCounts,
} from '@jobjam/shared';

// Rough rates so fixtures in different currencies can be compared; the real API owns this later.
const RUB_PER_UNIT: Readonly<Record<string, number>> = { RUB: 1, USD: 90, EUR: 98 };
const PERIOD_TO_MONTH = { month: 1, year: 1 / 12, hour: 168 } as const;

export class InvalidCursorError extends Error {
  constructor(cursor: string) {
    super(`Invalid cursor: ${cursor}`);
    this.name = 'InvalidCursorError';
  }
}

/** Upper bound of the range per month in RUB; null when the currency is unknown. */
export function monthlyRub(salary: Salary): number | null {
  const rate = RUB_PER_UNIT[salary.currency];
  const top = salary.max ?? salary.min;
  if (rate === undefined || top === null) return null;
  return top * rate * PERIOD_TO_MONTH[salary.period];
}

function matchesText(item: VacancyListItem, q: string): boolean {
  const haystack = [item.title, item.company.name, item.location ?? '', ...item.skills]
    .join(' ')
    .toLocaleLowerCase();
  return q
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

function matchesFilters(item: VacancyListItem, query: VacancyListQuery): boolean {
  if (query.q && !matchesText(item, query.q)) return false;
  if (query.sources.length > 0 && !item.sources.some((s) => query.sources.includes(s.key))) {
    return false;
  }
  if (
    query.workFormats.length > 0 &&
    (item.workFormat === null || !query.workFormats.includes(item.workFormat))
  ) {
    return false;
  }
  if (
    query.employmentTypes.length > 0 &&
    (item.employmentType === null || !query.employmentTypes.includes(item.employmentType))
  ) {
    return false;
  }
  if (query.salaryMin !== undefined) {
    const offered = item.salary ? monthlyRub(item.salary) : null;
    const wanted = query.salaryMin * (RUB_PER_UNIT[query.currency ?? 'RUB'] ?? 1);
    if (offered === null || offered < wanted) return false;
  }
  if (query.minScore !== undefined && (item.match?.overallScore ?? -1) < query.minScore) {
    return false;
  }
  if (query.skills.length > 0) {
    const own = new Set(item.skills.map((skill) => skill.toLocaleLowerCase()));
    if (!query.skills.every((skill) => own.has(skill.toLocaleLowerCase()))) return false;
  }
  return true;
}

function inTab(item: VacancyListItem, tab: VacancyListQuery['tab']): boolean {
  switch (tab) {
    case 'all':
      return !item.userState.ignored;
    case 'saved':
      return item.userState.saved && !item.userState.ignored;
    case 'ignored':
      return item.userState.ignored;
  }
}

const byNewest = (a: VacancyListItem, b: VacancyListItem) =>
  b.discoveredAt.localeCompare(a.discoveredAt) || a.id.localeCompare(b.id);

function compare(sort: VacancyListQuery['sort']) {
  switch (sort) {
    case 'newest':
      return byNewest;
    case 'relevance':
      return (a: VacancyListItem, b: VacancyListItem) =>
        (b.match?.overallScore ?? -1) - (a.match?.overallScore ?? -1) || byNewest(a, b);
    case 'salary':
      return (a: VacancyListItem, b: VacancyListItem) =>
        (b.salary ? (monthlyRub(b.salary) ?? -1) : -1) -
          (a.salary ? (monthlyRub(a.salary) ?? -1) : -1) || byNewest(a, b);
  }
}

function parseCursor(cursor: string | undefined): number {
  if (cursor === undefined) return 0;
  if (!/^\d{1,6}$/.test(cursor)) throw new InvalidCursorError(cursor);
  return Number(cursor);
}

/** What the vacancy feed API will do server-side: filter, count tabs, sort, cursor-paginate. */
export function queryVacancies(
  items: readonly VacancyListItem[],
  query: VacancyListQuery,
): VacancyPage {
  const filtered = items.filter((item) => matchesFilters(item, query));
  const counts: VacancyTabCounts = {
    all: filtered.filter((item) => inTab(item, 'all')).length,
    saved: filtered.filter((item) => inTab(item, 'saved')).length,
    ignored: filtered.filter((item) => inTab(item, 'ignored')).length,
  };
  const sorted = filtered.filter((item) => inTab(item, query.tab)).sort(compare(query.sort));
  const offset = parseCursor(query.cursor);
  const end = offset + query.limit;
  return {
    items: sorted.slice(offset, end),
    nextCursor: end < sorted.length ? String(end) : null,
    total: sorted.length,
    counts,
  };
}
