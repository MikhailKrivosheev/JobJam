import {
  type AutomationRules,
  automationRulesSchema,
  type AutomationSettings,
  currencyCodeSchema,
} from '@jobjam/shared';
import { z } from 'zod';

export const RULE_CURRENCIES = ['RUB', 'USD', 'EUR'] as const;
export const DAILY_LIMIT_OPTIONS = [1, 3, 5, 10, 15, 20, 30, 50] as const;

/** The preset limits plus the current one, which the API may have set to any 1–50. */
export function dailyLimitOptions(current: number): number[] {
  return [...new Set([...DAILY_LIMIT_OPTIONS, current])].toSorted((a, b) => a - b);
}

/** Ids of profiles that still exist; while the list is unknown, keep them all. */
export function existingProfileIds(
  ids: readonly (string | undefined)[],
  profiles: readonly { id: string }[] | undefined,
): string[] {
  const defined = ids.filter((id): id is string => id !== undefined);
  if (!profiles) return defined;
  const known = new Set(profiles.map((profile) => profile.id));
  return defined.filter((id) => known.has(id));
}

// The salary input holds text; empty means "no minimum".
export const rulesFormSchema = automationRulesSchema
  .omit({ minSalary: true })
  .extend({
    salaryAmount: z
      .string()
      .trim()
      .regex(/^(?:[1-9]\d{0,8})?$/, { error: 'invalid' }),
    salaryCurrency: currencyCodeSchema,
  })
  .transform(({ salaryAmount, salaryCurrency, ...rules }): AutomationRules => ({
    ...rules,
    minSalary: salaryAmount ? { amount: Number(salaryAmount), currency: salaryCurrency } : null,
  }));

export type RulesFormValues = z.input<typeof rulesFormSchema>;
export type RulesFormOutput = z.output<typeof rulesFormSchema>;

export function toRulesFormValues(settings: AutomationSettings): RulesFormValues {
  return {
    dailyLimit: settings.dailyLimit,
    minScore: settings.minScore,
    salaryAmount: settings.minSalary ? String(settings.minSalary.amount) : '',
    salaryCurrency: settings.minSalary?.currency ?? 'USD',
    locations: settings.locations,
    workFormats: settings.workFormats,
    employmentTypes: settings.employmentTypes,
    excludedCompanies: settings.excludedCompanies,
    excludedKeywords: settings.excludedKeywords,
    searchProfileIds: settings.searchProfileIds,
    applicationLanguage: settings.applicationLanguage,
    coverLetter: settings.coverLetter,
  };
}
