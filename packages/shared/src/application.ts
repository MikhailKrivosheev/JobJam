import { z } from 'zod';
import {
  applicationStatusSchema,
  type ApplicationStatus,
  automationModeSchema,
  localeSchema,
  sourceKeySchema,
  statusChangeSourceSchema,
  submissionStateSchema,
  workFormatSchema,
} from './enums.js';
import { salarySchema, scoreSchema, vacancyCompanySchema } from './vacancy.js';

export const NEXT_ACTION_TYPES = [
  'apply',
  'follow_up',
  'reply',
  'interview',
  'test_task',
  'offer_decision',
] as const;
export const nextActionTypeSchema = z.enum(NEXT_ACTION_TYPES);
export type NextActionType = z.infer<typeof nextActionTypeSchema>;

export const applicationNextActionSchema = z.object({
  type: nextActionTypeSchema,
  dueAt: z.iso.datetime().nullable(),
});
export type ApplicationNextAction = z.infer<typeof applicationNextActionSchema>;

export const applicationVacancyRefSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1),
  company: vacancyCompanySchema,
  salary: salarySchema.nullable(),
  location: z.string().nullable(),
  workFormat: workFormatSchema.nullable(),
  source: sourceKeySchema,
  url: z.url({ protocol: /^https?$/ }),
});
export type ApplicationVacancyRef = z.infer<typeof applicationVacancyRefSchema>;

export const applicationListItemSchema = z.object({
  id: z.uuid(),
  vacancy: applicationVacancyRefSchema,
  status: applicationStatusSchema,
  /** Who set the current status; `verified` means a source integration confirmed it. */
  statusSource: statusChangeSourceSchema,
  statusChangedAt: z.iso.datetime(),
  appliedAt: z.iso.datetime().nullable(),
  matchScore: scoreSchema.nullable(),
  lastActivityAt: z.iso.datetime(),
  nextAction: applicationNextActionSchema.nullable(),
});
export type ApplicationListItem = z.infer<typeof applicationListItemSchema>;

export const APPLICATION_NOTE_MAX = 2000;

export const applicationHistoryEntrySchema = z.object({
  id: z.uuid(),
  from: applicationStatusSchema.nullable(),
  status: applicationStatusSchema,
  source: statusChangeSourceSchema,
  at: z.iso.datetime(),
  note: z.string().nullable(),
});
export type ApplicationHistoryEntry = z.infer<typeof applicationHistoryEntrySchema>;

export const applicationNoteSchema = z.object({
  id: z.uuid(),
  text: z.string().min(1).max(APPLICATION_NOTE_MAX),
  at: z.iso.datetime(),
});
export type ApplicationNote = z.infer<typeof applicationNoteSchema>;

export const COVER_LETTER_ORIGINS = ['ai_generated', 'user_written', 'ai_edited_by_user'] as const;
export const coverLetterOriginSchema = z.enum(COVER_LETTER_ORIGINS);
export type CoverLetterOrigin = z.infer<typeof coverLetterOriginSchema>;

/** The exact letter text that was submitted; later edits of the draft do not change it. */
export const submittedCoverLetterSchema = z.object({
  text: z.string().min(1),
  language: localeSchema,
  /** Who wrote the text that was sent: shown so an AI letter is never passed off as the user's. */
  origin: coverLetterOriginSchema,
  createdAt: z.iso.datetime(),
});
export type SubmittedCoverLetter = z.infer<typeof submittedCoverLetterSchema>;

export const applicationDetailsSchema = applicationListItemSchema.extend({
  /** Who sent it: the user, the agent after confirmation, or the agent alone; null until sent. */
  mode: automationModeSchema.nullable(),
  submissionState: submissionStateSchema.nullable(),
  /** Oldest first. */
  history: z.array(applicationHistoryEntrySchema),
  /** Newest first. */
  notes: z.array(applicationNoteSchema),
  coverLetter: submittedCoverLetterSchema.nullable(),
});
export type ApplicationDetails = z.infer<typeof applicationDetailsSchema>;

export const applicationListQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  sources: z.array(sourceKeySchema).default([]),
});
export type ApplicationListQuery = z.infer<typeof applicationListQuerySchema>;

// The whole pipeline at once: the board needs every column, and one person's CRM stays small.
export const applicationListSchema = z.object({
  items: z.array(applicationListItemSchema),
});
export type ApplicationList = z.infer<typeof applicationListSchema>;

export const applicationStatusUpdateSchema = z
  .object({
    status: applicationStatusSchema,
    note: z.string().trim().max(500, { error: 'too_long' }).optional(),
  })
  .strict();
export type ApplicationStatusUpdate = z.infer<typeof applicationStatusUpdateSchema>;

/** Undo of the latest status change, named by its history entry. */
export const applicationStatusRevertSchema = z.object({ entryId: z.uuid() }).strict();
export type ApplicationStatusRevert = z.infer<typeof applicationStatusRevertSchema>;

export const applicationNoteInputSchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, { error: 'required' })
      .max(APPLICATION_NOTE_MAX, { error: 'too_long' }),
  })
  .strict();
export type ApplicationNoteInput = z.infer<typeof applicationNoteInputSchema>;

// Statuses that mean the application was actually sent.
const SENT_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  'applied',
  'viewed',
  'responded',
  'interview',
  'offer',
  'rejected',
]);

const NEXT_ACTION_BY_STATUS: Record<ApplicationStatus, NextActionType | null> = {
  discovered: 'apply',
  saved: 'apply',
  ready_to_apply: 'apply',
  applied: 'follow_up',
  viewed: 'follow_up',
  responded: 'reply',
  interview: 'interview',
  offer: 'offer_decision',
  rejected: null,
  withdrawn: null,
};

export class StaleRevertError extends Error {
  constructor() {
    super('Only the latest status change can be undone');
    this.name = 'StaleRevertError';
  }
}

export class SameStatusError extends Error {
  constructor() {
    super('The application already has this status');
    this.name = 'SameStatusError';
  }
}

/**
 * A manual status change: any status may follow any other (the user corrects their own CRM), but
 * never the same one. Writes a history entry, keeps the first `appliedAt`, suggests the next step.
 * Marking an application as sent by hand records it as the user's own, never the agent's.
 */
export function applyApplicationStatusChange(
  application: ApplicationDetails,
  update: ApplicationStatusUpdate,
  { at, entryId }: { at: string; entryId: string },
): ApplicationDetails {
  if (update.status === application.status) throw new SameStatusError();
  const entry: ApplicationHistoryEntry = {
    id: entryId,
    from: application.status,
    status: update.status,
    source: 'manual',
    at,
    note: update.note ? update.note : null,
  };
  const nextType = NEXT_ACTION_BY_STATUS[update.status];
  const sentNow = application.appliedAt === null && SENT_STATUSES.has(update.status);
  return {
    ...application,
    status: update.status,
    statusSource: 'manual',
    statusChangedAt: at,
    lastActivityAt: at,
    appliedAt: sentNow ? at : application.appliedAt,
    mode: sentNow ? 'manual' : application.mode,
    submissionState: sentNow ? 'submitted' : application.submissionState,
    // A date set for the old step (an interview slot) does not carry over to the new one.
    nextAction: nextType ? { type: nextType, dueAt: null } : null,
    history: [...application.history, entry],
  };
}

/**
 * Undo of the latest status change: every field comes back from `before` (the server keeps it), so a
 * mistaken "applied" leaves no send date or sender behind. Notes written since then stay.
 */
export function revertApplicationStatusChange(
  current: ApplicationDetails,
  before: ApplicationDetails,
  { entryId }: ApplicationStatusRevert,
): ApplicationDetails {
  if (
    current.history.at(-1)?.id !== entryId ||
    before.id !== current.id ||
    before.history.length !== current.history.length - 1
  ) {
    throw new StaleRevertError();
  }
  const latestNote = current.notes[0]?.at;
  return {
    ...before,
    notes: current.notes,
    lastActivityAt:
      latestNote && latestNote > before.lastActivityAt ? latestNote : before.lastActivityAt,
  };
}
