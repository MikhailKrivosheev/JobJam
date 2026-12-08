import { type AutomationSettings, automationRulesSchema } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import {
  dailyLimitOptions,
  existingProfileIds,
  rulesFormSchema,
  toRulesFormValues,
} from './rules-form-schema';

const settings: AutomationSettings = {
  enabled: true,
  mode: 'assisted',
  dailyLimit: 10,
  minScore: 75,
  minSalary: { amount: 3000, currency: 'USD' },
  locations: ['Berlin'],
  workFormats: ['remote'],
  employmentTypes: ['full_time'],
  sources: ['hh'],
  automaticAuthorizedAt: null,
  excludedCompanies: ['Acme'],
  excludedKeywords: [],
  searchProfileIds: [],
  applicationLanguage: 'auto',
  coverLetter: { tone: 'concise', customInstructions: '' },
};

describe('auto apply rules form', () => {
  it('round-trips the rules of the settings', () => {
    const values = toRulesFormValues(settings);
    expect(values.salaryAmount).toBe('3000');
    // The rules schema drops the switches (enabled, mode, sources) that live outside the form.
    expect(rulesFormSchema.parse(values)).toEqual(automationRulesSchema.parse(settings));
  });

  it('treats an empty salary as no minimum and keeps the currency choice out of it', () => {
    const values = { ...toRulesFormValues(settings), salaryAmount: '  ' };
    expect(rulesFormSchema.parse(values).minSalary).toBeNull();
    expect(toRulesFormValues({ ...settings, minSalary: null })).toMatchObject({
      salaryAmount: '',
      salaryCurrency: 'USD',
    });
  });

  it('rejects zero, signs and letters in the salary', () => {
    for (const salaryAmount of ['0', '-5', '12a', '1e5', '1234567890']) {
      const result = rulesFormSchema.safeParse({ ...toRulesFormValues(settings), salaryAmount });
      expect(result.error?.issues[0]?.path).toEqual(['salaryAmount']);
    }
  });

  it('bounds the daily limit and trims custom instructions', () => {
    const values = toRulesFormValues(settings);
    expect(rulesFormSchema.safeParse({ ...values, dailyLimit: 0 }).success).toBe(false);
    const parsed = rulesFormSchema.parse({
      ...values,
      coverLetter: { tone: 'friendly', customInstructions: '  short  ' },
    });
    expect(parsed.coverLetter.customInstructions).toBe('short');
  });
});

describe('rule helpers', () => {
  it('keeps a daily limit that is not one of the presets', () => {
    expect(dailyLimitOptions(7)).toEqual([1, 3, 5, 7, 10, 15, 20, 30, 50]);
    expect(dailyLimitOptions(10)).toEqual([1, 3, 5, 10, 15, 20, 30, 50]);
  });

  it('drops deleted search profiles, but only once the list is known', () => {
    const ids = ['a', 'gone'];
    expect(existingProfileIds(ids, [{ id: 'a' }])).toEqual(['a']);
    expect(existingProfileIds(ids, undefined)).toEqual(ids);
  });
});
