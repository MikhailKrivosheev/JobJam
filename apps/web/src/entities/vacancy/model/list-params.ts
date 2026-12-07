import {
  currencyCodeSchema,
  employmentTypeSchema,
  scoreSchema,
  sourceKeySchema,
  type VacancyListQuery,
  vacancyListTabSchema,
  vacancySortSchema,
  workFormatSchema,
} from '@jobjam/shared';
import type { z } from 'zod';

/** Everything in the list query that lives in the URL (no cursor / page size). */
export type VacancyFilters = Omit<VacancyListQuery, 'cursor' | 'limit'>;

export const DEFAULT_VACANCY_FILTERS: VacancyFilters = {
  tab: 'all',
  sources: [],
  workFormats: [],
  employmentTypes: [],
  skills: [],
  sort: 'relevance',
};

const PARAM = {
  tab: 'tab',
  q: 'q',
  sources: 'source',
  workFormats: 'format',
  employmentTypes: 'employment',
  salaryMin: 'salary',
  currency: 'currency',
  minScore: 'score',
  skills: 'skills',
  sort: 'sort',
} as const satisfies Record<keyof VacancyFilters, string>;

const MAX_SKILLS = 20;

function one<T>(schema: z.ZodType<T>, raw: string | null): T | undefined {
  if (raw === null) return undefined;
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

function list<T>(schema: z.ZodType<T>, raw: string | null): T[] {
  if (!raw) return [];
  const values = raw.split(',').flatMap((part) => {
    const parsed = schema.safeParse(part.trim());
    return parsed.success ? [parsed.data] : [];
  });
  return [...new Set(values)];
}

function positiveInt(raw: string | null, max: number): number | undefined {
  if (raw === null || !/^\d{1,9}$/.test(raw)) return undefined;
  const value = Number(raw);
  return value > 0 && value <= max ? value : undefined;
}

/** Each parameter is validated on its own, so one bad value does not reset the rest. */
export function parseVacancyFilters(params: URLSearchParams): VacancyFilters {
  const q = params.get(PARAM.q)?.trim().slice(0, 200);
  const minScore = positiveInt(params.get(PARAM.minScore), 100);
  const skills = (params.get(PARAM.skills) ?? '')
    .split(',')
    .map((skill) => skill.trim().slice(0, 64))
    .filter(Boolean)
    .slice(0, MAX_SKILLS);
  return {
    tab: one(vacancyListTabSchema, params.get(PARAM.tab)) ?? DEFAULT_VACANCY_FILTERS.tab,
    ...(q ? { q } : {}),
    sources: list(sourceKeySchema, params.get(PARAM.sources)),
    workFormats: list(workFormatSchema, params.get(PARAM.workFormats)),
    employmentTypes: list(employmentTypeSchema, params.get(PARAM.employmentTypes)),
    ...optional('salaryMin', positiveInt(params.get(PARAM.salaryMin), 100_000_000)),
    ...optional('currency', one(currencyCodeSchema, params.get(PARAM.currency))),
    ...optional('minScore', minScore === undefined ? undefined : scoreSchema.parse(minScore)),
    skills: [...new Set(skills)],
    sort: one(vacancySortSchema, params.get(PARAM.sort)) ?? DEFAULT_VACANCY_FILTERS.sort,
  };
}

function optional<K extends string, V>(key: K, value: V | undefined): Partial<Record<K, V>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, V>);
}

/** Writes non-default filters into a copy of `base`, keeping unrelated params (`vacancy`, `state`). */
export function writeVacancyFilters(
  base: URLSearchParams,
  filters: VacancyFilters,
): URLSearchParams {
  const next = new URLSearchParams(base);
  for (const name of Object.values(PARAM)) next.delete(name);
  const set = (name: string, value: string | number | undefined) => {
    if (value !== undefined && value !== '') next.set(name, String(value));
  };
  if (filters.tab !== DEFAULT_VACANCY_FILTERS.tab) set(PARAM.tab, filters.tab);
  set(PARAM.q, filters.q?.trim());
  set(PARAM.sources, filters.sources.join(','));
  set(PARAM.workFormats, filters.workFormats.join(','));
  set(PARAM.employmentTypes, filters.employmentTypes.join(','));
  set(PARAM.salaryMin, filters.salaryMin);
  if (filters.salaryMin !== undefined) set(PARAM.currency, filters.currency);
  set(PARAM.minScore, filters.minScore);
  set(PARAM.skills, filters.skills.join(','));
  if (filters.sort !== DEFAULT_VACANCY_FILTERS.sort) set(PARAM.sort, filters.sort);
  return next;
}

/** Groups set in the filters panel (search, tab and sort are not counted). */
export function countActiveFilters(filters: VacancyFilters): number {
  return [
    filters.sources.length > 0,
    filters.workFormats.length > 0,
    filters.employmentTypes.length > 0,
    filters.salaryMin !== undefined,
    filters.minScore !== undefined,
    filters.skills.length > 0,
  ].filter(Boolean).length;
}

export function clearPanelFilters(filters: VacancyFilters): VacancyFilters {
  return {
    tab: filters.tab,
    ...(filters.q ? { q: filters.q } : {}),
    sources: [],
    workFormats: [],
    employmentTypes: [],
    skills: [],
    sort: filters.sort,
  };
}
