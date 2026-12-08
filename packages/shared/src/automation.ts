import { z } from 'zod';
import {
  automationModeSchema,
  coverLetterToneSchema,
  employmentTypeSchema,
  sourceKeySchema,
  workFormatSchema,
} from './enums.js';
import { automationActivityItemSchema } from './overview.js';
import { cursorPageSchema, cursorSchema } from './pagination.js';
import { currencyCodeSchema, scoreSchema } from './vacancy.js';

export const APPLICATION_LANGUAGES = ['auto', 'ru', 'en'] as const;
export const applicationLanguageSchema = z.enum(APPLICATION_LANGUAGES);
export type ApplicationLanguage = z.infer<typeof applicationLanguageSchema>;

export const AUTOMATION_LIMITS = {
  dailyLimit: { min: 1, max: 50 },
  listItems: 50,
  itemLength: 100,
  customInstructions: 1000,
} as const;

const ruleText = z
  .string()
  .trim()
  .min(1, { error: 'required' })
  .max(AUTOMATION_LIMITS.itemLength, { error: 'too_long' });
const ruleList = z.array(ruleText).max(AUTOMATION_LIMITS.listItems, { error: 'too_many' });

export const minSalaryRuleSchema = z.object({
  amount: z.number({ error: 'invalid' }).int({ error: 'invalid' }).positive({ error: 'invalid' }),
  currency: currencyCodeSchema,
});
export type MinSalaryRule = z.infer<typeof minSalaryRuleSchema>;

/** What the agent may apply to. An empty list means "no restriction" for that rule. */
export const automationRulesSchema = z.object({
  dailyLimit: z
    .number()
    .int()
    .min(AUTOMATION_LIMITS.dailyLimit.min)
    .max(AUTOMATION_LIMITS.dailyLimit.max),
  minScore: scoreSchema,
  minSalary: minSalaryRuleSchema.nullable(),
  locations: ruleList,
  workFormats: z.array(workFormatSchema),
  employmentTypes: z.array(employmentTypeSchema),
  excludedCompanies: ruleList,
  excludedKeywords: ruleList,
  searchProfileIds: z.array(z.uuid()).max(AUTOMATION_LIMITS.listItems),
  applicationLanguage: applicationLanguageSchema,
  coverLetter: z.object({
    tone: coverLetterToneSchema,
    customInstructions: z
      .string()
      .trim()
      .max(AUTOMATION_LIMITS.customInstructions, { error: 'too_long' }),
  }),
});
export type AutomationRules = z.infer<typeof automationRulesSchema>;

export const automationSettingsSchema = automationRulesSchema.extend({
  enabled: z.boolean(),
  mode: automationModeSchema,
  /** Sources the agent may use; a source still has to be connected in Integrations. */
  sources: z.array(sourceKeySchema),
  /** Set by the server when the user confirms automatic submissions; the proof of consent. */
  automaticAuthorizedAt: z.iso.datetime().nullable(),
});
export type AutomationSettings = z.infer<typeof automationSettingsSchema>;

export const automationSettingsUpdateSchema = automationSettingsSchema
  .omit({ automaticAuthorizedAt: true })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { error: 'empty_update' });
export type AutomationSettingsUpdate = z.infer<typeof automationSettingsUpdateSchema>;

export const AUTOMATION_LOG_KINDS = ['applied', 'assisted_pending', 'skipped', 'failed'] as const;
export const automationLogKindSchema = z.enum(AUTOMATION_LOG_KINDS);
export type AutomationLogKind = z.infer<typeof automationLogKindSchema>;

export const automationLogItemSchema = automationActivityItemSchema.extend({
  kind: automationLogKindSchema,
  source: sourceKeySchema,
});
export type AutomationLogItem = z.infer<typeof automationLogItemSchema>;

export const automationLogQuerySchema = z.object({
  kinds: z.array(automationLogKindSchema).default([]),
  cursor: cursorSchema.optional(),
  limit: z.number().int().min(1).max(100).default(20),
});
export type AutomationLogQuery = z.infer<typeof automationLogQuerySchema>;

export const automationLogPageSchema = cursorPageSchema(automationLogItemSchema);
export type AutomationLogPage = z.infer<typeof automationLogPageSchema>;

export const automationStatusSchema = z.object({
  enabled: z.boolean(),
  mode: automationModeSchema,
  appliedToday: z.number().int().nonnegative(),
  dailyLimit: z.number().int().positive(),
  lastRunAt: z.iso.datetime().nullable(),
});
export type AutomationStatus = z.infer<typeof automationStatusSchema>;

/** Turning on automatic submissions needs an explicit "yes" (master prompt §4.7). */
export function needsAuthorization(
  settings: Pick<AutomationSettings, 'enabled' | 'mode'>,
  update: AutomationSettingsUpdate,
): boolean {
  const next = { ...settings, ...update };
  const wasAutomatic = settings.enabled && settings.mode === 'automatic';
  return next.enabled && next.mode === 'automatic' && !wasAutomatic;
}
