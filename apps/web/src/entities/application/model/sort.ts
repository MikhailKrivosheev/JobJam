import {
  APPLICATION_STATUSES,
  type ApplicationListItem,
  type ApplicationStatus,
  type SourceKey,
} from '@jobjam/shared';
import { z } from 'zod';

// Salary is not sortable: ranges come in different currencies and periods, and comparing them
// needs exchange rates that only the API will have.
export const APPLICATION_SORT_KEYS = [
  'position',
  'company',
  'source',
  'appliedAt',
  'match',
  'status',
  'lastActivity',
  'nextAction',
] as const;
export const applicationSortKeySchema = z.enum(APPLICATION_SORT_KEYS);
export type ApplicationSortKey = z.infer<typeof applicationSortKeySchema>;
export type SortDirection = 'asc' | 'desc';

export interface ApplicationSort {
  key: ApplicationSortKey;
  dir: SortDirection;
}

export const DEFAULT_APPLICATION_SORT: ApplicationSort = { key: 'lastActivity', dir: 'desc' };

const STATUS_ORDER = new Map<ApplicationStatus, number>(
  APPLICATION_STATUSES.map((status, index) => [status, index]),
);

type SortValue = string | number | null;

function valueOf(
  item: ApplicationListItem,
  key: ApplicationSortKey,
  sourceName: (source: SourceKey) => string,
): SortValue {
  switch (key) {
    case 'position':
      return item.vacancy.title;
    case 'company':
      return item.vacancy.company.name;
    case 'source':
      // Sorted by what the column shows ("Хабр Карьера"), not by the key ("habr").
      return sourceName(item.vacancy.source);
    case 'appliedAt':
      return item.appliedAt;
    case 'match':
      return item.matchScore;
    case 'status':
      return STATUS_ORDER.get(item.status) ?? 0;
    case 'lastActivity':
      return item.lastActivityAt;
    case 'nextAction':
      return item.nextAction?.dueAt ?? null;
  }
}

const TEXT_KEYS: ReadonlySet<ApplicationSortKey> = new Set(['position', 'company', 'source']);

/**
 * Stable sort; empty values always go last, whatever the direction. Text uses the locale's
 * collation, ISO dates compare as strings.
 */
export function sortApplications(
  items: readonly ApplicationListItem[],
  { key, dir }: ApplicationSort,
  locale: string,
  sourceName: (source: SourceKey) => string = (source) => source,
): ApplicationListItem[] {
  const collator = new Intl.Collator(locale, { sensitivity: 'base', numeric: true });
  const sign = dir === 'asc' ? 1 : -1;
  return items.toSorted((a, b) => {
    const left = valueOf(a, key, sourceName);
    const right = valueOf(b, key, sourceName);
    if (left === null || right === null) {
      if (left === right) return a.id.localeCompare(b.id);
      return left === null ? 1 : -1;
    }
    let order: number;
    if (typeof left === 'number' && typeof right === 'number') order = left - right;
    else if (TEXT_KEYS.has(key)) order = collator.compare(String(left), String(right));
    else order = String(left).localeCompare(String(right));
    return order * sign || a.id.localeCompare(b.id);
  });
}
