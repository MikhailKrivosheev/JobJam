import {
  currencyCodeSchema,
  employmentTypeSchema,
  languageLevelSchema,
  type SearchProfile,
  searchFrequencySchema,
  searchProfileInputSchema,
  seniorityLevelSchema,
  sourceKeySchema,
  workFormatSchema,
} from '@jobjam/shared';
import { z } from 'zod';

export const PROFILE_CURRENCIES = ['RUB', 'USD', 'EUR'] as const;

const amount = z
  .string()
  .trim()
  .regex(/^(?:[1-9]\d{0,8})?$/, { error: 'invalid' });

// Salary inputs hold text; the shared schema then checks the range and required fields, and its
// issue paths (`name`, `titles`, `salaryMax`) match the form fields.
export const profileFormSchema = z
  .object({
    name: z.string(),
    titles: z.array(z.string()),
    keywords: z.array(z.string()),
    excludedKeywords: z.array(z.string()),
    technologies: z.array(z.string()),
    salaryMin: amount,
    salaryMax: amount,
    currency: currencyCodeSchema,
    locations: z.array(z.string()),
    workFormats: z.array(workFormatSchema),
    employmentTypes: z.array(employmentTypeSchema),
    seniority: z.array(seniorityLevelSchema),
    englishLevel: languageLevelSchema.nullable(),
    sources: z.array(sourceKeySchema),
    frequency: searchFrequencySchema,
  })
  .transform(({ salaryMin, salaryMax, currency, ...rest }) => {
    const min = salaryMin ? Number(salaryMin) : null;
    const max = salaryMax ? Number(salaryMax) : null;
    return {
      ...rest,
      salaryMin: min,
      salaryMax: max,
      currency: min !== null || max !== null ? currency : null,
    };
  })
  .pipe(searchProfileInputSchema);

export type ProfileFormValues = z.input<typeof profileFormSchema>;
export type ProfileFormOutput = z.output<typeof profileFormSchema>;

export function toProfileFormValues(profile: SearchProfile | null): ProfileFormValues {
  if (!profile) {
    return {
      name: '',
      titles: [],
      keywords: [],
      excludedKeywords: [],
      technologies: [],
      salaryMin: '',
      salaryMax: '',
      currency: 'RUB',
      locations: [],
      workFormats: [],
      employmentTypes: [],
      seniority: [],
      englishLevel: null,
      sources: ['hh', 'habr', 'telegram'],
      frequency: 'daily',
    };
  }
  return {
    name: profile.name,
    titles: profile.titles,
    keywords: profile.keywords,
    excludedKeywords: profile.excludedKeywords,
    technologies: profile.technologies,
    salaryMin: profile.salaryMin === null ? '' : String(profile.salaryMin),
    salaryMax: profile.salaryMax === null ? '' : String(profile.salaryMax),
    currency: profile.currency ?? 'RUB',
    locations: profile.locations,
    workFormats: profile.workFormats,
    employmentTypes: profile.employmentTypes,
    seniority: profile.seniority,
    englishLevel: profile.englishLevel,
    sources: profile.sources,
    frequency: profile.frequency,
  };
}
