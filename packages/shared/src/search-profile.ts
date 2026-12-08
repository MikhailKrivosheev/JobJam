import { z } from 'zod';
import {
  employmentTypeSchema,
  seniorityLevelSchema,
  sourceKeySchema,
  workFormatSchema,
} from './enums.js';
import { currencyCodeSchema, languageLevelSchema } from './vacancy.js';

export const SEARCH_FREQUENCIES = ['manual', 'hourly', 'every_6_hours', 'daily', 'weekly'] as const;
export const searchFrequencySchema = z.enum(SEARCH_FREQUENCIES);
export type SearchFrequency = z.infer<typeof searchFrequencySchema>;

/** `SearchProfile.intervalMinutes` in the database; null = manual runs only. */
export const SEARCH_FREQUENCY_MINUTES = {
  manual: null,
  hourly: 60,
  every_6_hours: 360,
  daily: 1440,
  weekly: 10_080,
} as const satisfies Record<SearchFrequency, number | null>;

export const SEARCH_PROFILE_STATUSES = ['active', 'paused'] as const;
export const searchProfileStatusSchema = z.enum(SEARCH_PROFILE_STATUSES);
export type SearchProfileStatus = z.infer<typeof searchProfileStatusSchema>;

export const SEARCH_PROFILE_LIMITS = { name: 80, listItems: 30, itemLength: 64 } as const;

const term = z
  .string()
  .trim()
  .min(1, { error: 'required' })
  .max(SEARCH_PROFILE_LIMITS.itemLength, { error: 'too_long' });
const terms = z.array(term).max(SEARCH_PROFILE_LIMITS.listItems, { error: 'too_many' });
const salaryBound = z
  .number({ error: 'invalid' })
  .int({ error: 'invalid' })
  .positive({ error: 'invalid' })
  .nullable();

const searchProfileFields = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: 'required' })
    .max(SEARCH_PROFILE_LIMITS.name, { error: 'too_long' }),
  titles: terms,
  keywords: terms,
  excludedKeywords: terms,
  technologies: terms,
  salaryMin: salaryBound,
  salaryMax: salaryBound,
  currency: currencyCodeSchema.nullable(),
  locations: terms,
  workFormats: z.array(workFormatSchema),
  employmentTypes: z.array(employmentTypeSchema),
  seniority: z.array(seniorityLevelSchema),
  /** Minimum English level the vacancy may require; null = any. */
  englishLevel: languageLevelSchema.nullable(),
  sources: z.array(sourceKeySchema),
  frequency: searchFrequencySchema,
});

type SalaryFields = Partial<
  Pick<z.infer<typeof searchProfileFields>, 'salaryMin' | 'salaryMax' | 'currency'>
>;
type ProfileRule = { check: (value: SalaryFields) => boolean; error: string; path: string[] };

const SALARY_RULES: readonly ProfileRule[] = [
  {
    check: ({ salaryMin, salaryMax }) => !salaryMin || !salaryMax || salaryMin <= salaryMax,
    error: 'salary_range',
    path: ['salaryMax'],
  },
  {
    check: ({ salaryMin, salaryMax, currency }) => (!salaryMin && !salaryMax) || Boolean(currency),
    error: 'currency_required',
    path: ['currency'],
  },
];

function withSalaryRules<T extends z.ZodType<SalaryFields>>(schema: T) {
  return schema.superRefine((value, ctx) => {
    for (const rule of SALARY_RULES) {
      if (!rule.check(value)) {
        ctx.addIssue({ code: 'custom', message: rule.error, path: rule.path });
      }
    }
  });
}

export const searchProfileInputSchema = withSalaryRules(
  searchProfileFields.refine(
    (value) => value.titles.length + value.keywords.length + value.technologies.length > 0,
    { error: 'search_terms_required', path: ['titles'] },
  ),
);
export type SearchProfileInput = z.infer<typeof searchProfileInputSchema>;

/** Partial update; the salary rules apply to the fields sent together. */
export const searchProfileUpdateSchema = withSalaryRules(
  searchProfileFields
    .extend({ status: searchProfileStatusSchema })
    .partial()
    .strict()
    .refine((value) => Object.keys(value).length > 0, { error: 'empty_update' }),
);
export type SearchProfileUpdate = z.infer<typeof searchProfileUpdateSchema>;

export const searchProfileSchema = searchProfileFields.extend({
  id: z.uuid(),
  status: searchProfileStatusSchema,
  lastRunAt: z.iso.datetime().nullable(),
  /** Vacancies found by this profile over its lifetime. */
  foundCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type SearchProfile = z.infer<typeof searchProfileSchema>;
