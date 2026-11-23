import { z } from 'zod';
import {
  coverLetterToneSchema,
  localeSchema,
  notificationTypeSchema,
  sourceKeySchema,
} from './enums.js';

export const QUEUE_NAMES = {
  vacancyDiscovery: 'vacancy-discovery',
  sourceSync: 'source-sync',
  vacancyNormalize: 'vacancy-normalize',
  vacancyDedup: 'vacancy-dedup',
  aiAnalysis: 'ai-analysis',
  coverLetter: 'cover-letter',
  applicationSubmit: 'application-submit',
  applicationStatusSync: 'application-status-sync',
  notifications: 'notifications',
} as const;
export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
export const ALL_QUEUE_NAMES = Object.values(QUEUE_NAMES);

export const queuePayloadSchemas = {
  'vacancy-discovery': z.object({ userId: z.uuid(), searchProfileId: z.uuid() }),
  'source-sync': z.object({ sourceKey: sourceKeySchema, userId: z.uuid().optional() }),
  'vacancy-normalize': z.object({ vacancySourceId: z.uuid() }),
  'vacancy-dedup': z.object({ vacancyId: z.uuid() }),
  'ai-analysis': z.object({ userId: z.uuid(), vacancyId: z.uuid() }),
  'cover-letter': z.object({
    userId: z.uuid(),
    vacancyId: z.uuid(),
    tone: coverLetterToneSchema,
    language: localeSchema,
  }),
  'application-submit': z.object({ userId: z.uuid(), applicationId: z.uuid() }),
  'application-status-sync': z.object({ userId: z.uuid(), applicationId: z.uuid() }),
  notifications: z.object({
    userId: z.uuid(),
    type: notificationTypeSchema,
    title: z.string().min(1).max(200),
    body: z.string().max(2000),
  }),
} as const satisfies Record<QueueName, z.ZodType>;

export type QueuePayload<Q extends QueueName> = z.infer<(typeof queuePayloadSchemas)[Q]>;

// Failed jobs (the dead-letter set) are bounded because Redis runs with `noeviction`;
// the durable failure record is AutomationLog.
export const DEFAULT_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 5_000 },
  removeOnComplete: { age: 24 * 60 * 60, count: 1_000 },
  removeOnFail: { age: 30 * 24 * 60 * 60, count: 10_000 },
} as const;
