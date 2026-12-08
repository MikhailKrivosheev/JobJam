import { z } from 'zod';
import {
  type ApplicationStatus,
  applicationStatusSchema,
  employmentTypeSchema,
  seniorityLevelSchema,
  sourceKeySchema,
  workFormatSchema,
} from './enums.js';
import { cursorPageSchema, cursorSchema } from './pagination.js';

export const scoreSchema = z.number().int().min(0).max(100);

export const currencyCodeSchema = z.string().regex(/^[A-Z]{3}$/, { error: 'invalid_currency' });

export const SALARY_PERIODS = ['hour', 'month', 'year'] as const;
export const salaryPeriodSchema = z.enum(SALARY_PERIODS);
export type SalaryPeriod = z.infer<typeof salaryPeriodSchema>;

export const salarySchema = z
  .object({
    min: z.number().int().nonnegative().nullable(),
    max: z.number().int().nonnegative().nullable(),
    currency: currencyCodeSchema,
    period: salaryPeriodSchema,
  })
  .refine((salary) => salary.min !== null || salary.max !== null, { error: 'empty_salary' })
  .refine((salary) => salary.min === null || salary.max === null || salary.min <= salary.max, {
    error: 'salary_range',
  });
export type Salary = z.infer<typeof salarySchema>;

export const vacancyCompanySchema = z.object({
  name: z.string().min(1),
  logoUrl: z.url({ protocol: /^https$/ }).nullable(),
});
export type VacancyCompany = z.infer<typeof vacancyCompanySchema>;

/** One sighting of the vacancy on a platform (a deduplicated vacancy may have several). */
export const vacancySourceRefSchema = z.object({
  key: sourceKeySchema,
  url: z.url({ protocol: /^https?$/ }),
  publishedAt: z.iso.datetime().nullable(),
});
export type VacancySourceRef = z.infer<typeof vacancySourceRefSchema>;

export const VACANCY_RECOMMENDATIONS = ['strong_match', 'possible_match', 'poor_match'] as const;
export const vacancyRecommendationSchema = z.enum(VACANCY_RECOMMENDATIONS);
export type VacancyRecommendation = z.infer<typeof vacancyRecommendationSchema>;

export const vacancyMatchSummarySchema = z.object({
  overallScore: scoreSchema,
  recommendation: vacancyRecommendationSchema,
});
export type VacancyMatchSummary = z.infer<typeof vacancyMatchSummarySchema>;

export const vacancyUserStateSchema = z.object({
  /** Not stored: derived from the application (`savedFromApplication`). */
  saved: z.boolean(),
  ignored: z.boolean(),
  interesting: z.boolean(),
});
export type VacancyUserState = z.infer<typeof vacancyUserStateSchema>;

/** "Saved" is the application in status `saved`, the same card as the board's "Saved" column. */
export function savedFromApplication(status: ApplicationStatus | null): boolean {
  return status === 'saved';
}

/** Past `saved` the application is in progress: saving and unsaving the vacancy no longer touch it. */
export function isApplicationInProgress(status: ApplicationStatus | null): boolean {
  return status !== null && status !== 'discovered' && status !== 'saved';
}

export const vacancyListItemSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  company: vacancyCompanySchema,
  salary: salarySchema.nullable(),
  location: z.string().nullable(),
  workFormat: workFormatSchema.nullable(),
  employmentType: employmentTypeSchema.nullable(),
  seniority: seniorityLevelSchema.nullable(),
  skills: z.array(z.string().min(1)),
  sources: z.array(vacancySourceRefSchema).min(1),
  discoveredAt: z.iso.datetime(),
  match: vacancyMatchSummarySchema.nullable(),
  userState: vacancyUserStateSchema,
  applicationStatus: applicationStatusSchema.nullable(),
});
export type VacancyListItem = z.infer<typeof vacancyListItemSchema>;

/** Sub-scores are computed by code with fixed weights; the model only writes the texts. */
export const vacancyMatchSchema = z.object({
  overallScore: scoreSchema,
  skillsScore: scoreSchema,
  experienceScore: scoreSchema,
  salaryScore: scoreSchema,
  locationScore: scoreSchema,
  languageScore: scoreSchema,
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  strengths: z.array(z.string()),
  concerns: z.array(z.string()),
  recommendation: vacancyRecommendationSchema,
  explanation: z.string(),
});
export type VacancyMatch = z.infer<typeof vacancyMatchSchema>;

export const LANGUAGE_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'native'] as const;
export const languageLevelSchema = z.enum(LANGUAGE_LEVELS);
export type LanguageLevel = z.infer<typeof languageLevelSchema>;

export const vacancyLanguageSchema = z.object({
  /** ISO 639-1 code, e.g. `en`. */
  code: z.string().regex(/^[a-z]{2}$/),
  level: languageLevelSchema.nullable(),
});
export type VacancyLanguage = z.infer<typeof vacancyLanguageSchema>;

export const vacancyCompanyDetailsSchema = vacancyCompanySchema.extend({
  about: z.string().nullable(),
  website: z.url({ protocol: /^https?$/ }).nullable(),
  size: z.string().nullable(),
  industry: z.string().nullable(),
});
export type VacancyCompanyDetails = z.infer<typeof vacancyCompanyDetailsSchema>;

/** Texts come from external sources: untrusted, rendered as plain text only. */
export const vacancyDetailsSchema = vacancyListItemSchema.extend({
  company: vacancyCompanyDetailsSchema,
  description: z.string(),
  requirements: z.array(z.string()),
  responsibilities: z.array(z.string()),
  conditions: z.array(z.string()),
  languages: z.array(vacancyLanguageSchema),
  analysis: vacancyMatchSchema.nullable(),
});
export type VacancyDetails = z.infer<typeof vacancyDetailsSchema>;

export const VACANCY_LIST_TABS = ['all', 'saved', 'ignored'] as const;
export const vacancyListTabSchema = z.enum(VACANCY_LIST_TABS);
export type VacancyListTab = z.infer<typeof vacancyListTabSchema>;

export const VACANCY_SORTS = ['relevance', 'newest', 'salary'] as const;
export const vacancySortSchema = z.enum(VACANCY_SORTS);
export type VacancySort = z.infer<typeof vacancySortSchema>;

export const VACANCY_PAGE_LIMIT = { default: 12, max: 50 } as const;

export const vacancyListQuerySchema = z.object({
  tab: vacancyListTabSchema.default('all'),
  q: z.string().trim().max(200).optional(),
  sources: z.array(sourceKeySchema).default([]),
  workFormats: z.array(workFormatSchema).default([]),
  employmentTypes: z.array(employmentTypeSchema).default([]),
  salaryMin: z.number().int().positive().optional(),
  currency: currencyCodeSchema.optional(),
  minScore: scoreSchema.optional(),
  skills: z.array(z.string().trim().min(1).max(64)).max(20).default([]),
  sort: vacancySortSchema.default('relevance'),
  cursor: cursorSchema.optional(),
  limit: z.number().int().min(1).max(VACANCY_PAGE_LIMIT.max).default(VACANCY_PAGE_LIMIT.default),
});
export type VacancyListQuery = z.infer<typeof vacancyListQuerySchema>;
export type VacancyListQueryInput = z.input<typeof vacancyListQuerySchema>;

/** Counts per tab for the same search and filters. */
export const vacancyTabCountsSchema = z.object({
  all: z.number().int().nonnegative(),
  saved: z.number().int().nonnegative(),
  ignored: z.number().int().nonnegative(),
});
export type VacancyTabCounts = z.infer<typeof vacancyTabCountsSchema>;

export const vacancyPageSchema = cursorPageSchema(vacancyListItemSchema).extend({
  counts: vacancyTabCountsSchema,
});
export type VacancyPage = z.infer<typeof vacancyPageSchema>;

/** Partial update of the user's own marks; at least one flag. */
export const vacancyUserStateUpdateSchema = vacancyUserStateSchema
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { error: 'empty_update' });
export type VacancyUserStateUpdate = z.infer<typeof vacancyUserStateUpdateSchema>;

/** Saving and ignoring exclude each other: the newer mark wins. */
export function applyVacancyUserStateUpdate(
  state: VacancyUserState,
  update: VacancyUserStateUpdate,
): VacancyUserState {
  const next = { ...state, ...update };
  if (update.saved === true) next.ignored = false;
  if (update.ignored === true) next.saved = false;
  return next;
}
