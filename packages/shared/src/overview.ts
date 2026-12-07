import { z } from 'zod';
import { automationModeSchema, sourceKeySchema } from './enums.js';
import { scoreSchema } from './vacancy.js';

export const OVERVIEW_PERIODS = ['7d', '30d', '90d'] as const;
export const overviewPeriodSchema = z.enum(OVERVIEW_PERIODS);
export type OverviewPeriod = z.infer<typeof overviewPeriodSchema>;

export const OVERVIEW_PERIOD_DAYS = { '7d': 7, '30d': 30, '90d': 90 } as const satisfies Record<
  OverviewPeriod,
  number
>;

export const overviewMetricSchema = z.object({
  value: z.number().nonnegative(),
  /** Change vs the previous period of the same length, in percent; null when there is no base. */
  deltaPct: z.number().nullable(),
});
export type OverviewMetric = z.infer<typeof overviewMetricSchema>;

export const overviewStatsSchema = z.object({
  periodDays: z.number().int().positive(),
  found: overviewMetricSchema,
  relevant: overviewMetricSchema,
  applied: overviewMetricSchema,
  awaitingResponse: overviewMetricSchema,
  interviews: overviewMetricSchema,
  offers: overviewMetricSchema,
  rejections: overviewMetricSchema,
  /** Share of applications that reached an interview, 0..1. */
  conversionRate: overviewMetricSchema.extend({ value: z.number().min(0).max(1) }),
});
export type OverviewStats = z.infer<typeof overviewStatsSchema>;
export type OverviewMetricKey = Exclude<keyof OverviewStats, 'periodDays'>;

export const activityPointSchema = z.object({
  date: z.iso.date(),
  discovered: z.number().int().nonnegative(),
  applied: z.number().int().nonnegative(),
});
export type ActivityPoint = z.infer<typeof activityPointSchema>;

export const sourceShareSchema = z.object({
  source: sourceKeySchema,
  count: z.number().int().nonnegative(),
});
export type SourceShare = z.infer<typeof sourceShareSchema>;

export const agentStatusSchema = z.object({
  mode: automationModeSchema,
  enabled: z.boolean(),
});
export type AgentStatus = z.infer<typeof agentStatusSchema>;

export const AUTOMATION_ACTIVITY_KINDS = ['applied', 'skipped', 'failed'] as const;
export const automationActivityKindSchema = z.enum(AUTOMATION_ACTIVITY_KINDS);
export type AutomationActivityKind = z.infer<typeof automationActivityKindSchema>;

// Stable codes, translated by the web app.
export const AUTOMATION_REASONS = [
  'below_threshold',
  'excluded_company',
  'excluded_keyword',
  'daily_limit',
  'already_applied',
  'source_error',
  'apply_not_supported',
] as const;
export const automationReasonSchema = z.enum(AUTOMATION_REASONS);
export type AutomationReason = z.infer<typeof automationReasonSchema>;

export const automationActivityItemSchema = z.object({
  id: z.uuid(),
  kind: automationActivityKindSchema,
  vacancy: z.object({
    id: z.uuid(),
    title: z.string().min(1),
    companyName: z.string().min(1),
  }),
  reason: automationReasonSchema.nullable(),
  score: scoreSchema.nullable(),
  at: z.iso.datetime(),
});
export type AutomationActivityItem = z.infer<typeof automationActivityItemSchema>;
