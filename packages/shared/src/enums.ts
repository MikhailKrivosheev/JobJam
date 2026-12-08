import { z } from 'zod';

export const LOCALES = ['ru', 'en'] as const;
export const DEFAULT_LOCALE = 'ru' satisfies Locale;
export const localeSchema = z.enum(LOCALES);
export type Locale = z.infer<typeof localeSchema>;

export const SOURCE_KEYS = [
  'mock',
  'hh',
  'habr',
  'telegram',
  'linkedin',
  'indeed',
  'rss',
  'greenhouse',
  'lever',
  'ashby',
] as const;
export const sourceKeySchema = z.enum(SOURCE_KEYS);
export type SourceKey = z.infer<typeof sourceKeySchema>;

/** CRM pipeline of the master prompt (§4.8), in board order; the same enum in Prisma. */
export const APPLICATION_STATUSES = [
  'discovered',
  'saved',
  'ready_to_apply',
  'applied',
  'viewed',
  'responded',
  'interview',
  'offer',
  'rejected',
  'withdrawn',
] as const;
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;

/** Technical stage of sending an application; separate from the CRM status. */
export const SUBMISSION_STATES = ['draft', 'queued', 'submitted', 'failed'] as const;
export const submissionStateSchema = z.enum(SUBMISSION_STATES);
export type SubmissionState = z.infer<typeof submissionStateSchema>;

// `manual` = set by the user, `verified` = confirmed by the source, `system` = set by automation.
export const STATUS_CHANGE_SOURCES = ['manual', 'verified', 'system'] as const;
export const statusChangeSourceSchema = z.enum(STATUS_CHANGE_SOURCES);
export type StatusChangeSource = z.infer<typeof statusChangeSourceSchema>;

export const AUTOMATION_MODES = ['manual', 'assisted', 'automatic'] as const;
export const automationModeSchema = z.enum(AUTOMATION_MODES);
export type AutomationMode = z.infer<typeof automationModeSchema>;

export const INTEGRATION_STATUSES = ['connected', 'expired', 'revoked', 'error'] as const;
export const integrationStatusSchema = z.enum(INTEGRATION_STATUSES);
export type IntegrationStatus = z.infer<typeof integrationStatusSchema>;

export const WORK_FORMATS = ['remote', 'hybrid', 'office'] as const;
export const workFormatSchema = z.enum(WORK_FORMATS);
export type WorkFormat = z.infer<typeof workFormatSchema>;

export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'contract', 'internship'] as const;
export const employmentTypeSchema = z.enum(EMPLOYMENT_TYPES);
export type EmploymentType = z.infer<typeof employmentTypeSchema>;

export const SENIORITY_LEVELS = ['intern', 'junior', 'middle', 'senior', 'lead'] as const;
export const seniorityLevelSchema = z.enum(SENIORITY_LEVELS);
export type SeniorityLevel = z.infer<typeof seniorityLevelSchema>;

export const COVER_LETTER_TONES = ['formal', 'friendly', 'concise', 'enthusiastic'] as const;
export const coverLetterToneSchema = z.enum(COVER_LETTER_TONES);
export type CoverLetterTone = z.infer<typeof coverLetterToneSchema>;

export const NOTIFICATION_TYPES = [
  'system',
  'vacancy_match',
  'application_status',
  'automation',
] as const;
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

export const AUDIT_ACTIONS = [
  'auth.register',
  'auth.login',
  'auth.login_failed',
  'auth.logout',
  'auth.session_revoked',
  'profile.updated',
] as const;
export const auditActionSchema = z.enum(AUDIT_ACTIONS);
export type AuditAction = z.infer<typeof auditActionSchema>;
