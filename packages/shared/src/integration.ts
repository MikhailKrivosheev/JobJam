import { z } from 'zod';
import { INTEGRATION_STATUSES, sourceKeySchema } from './enums.js';

/** Stored statuses of a user's integration plus two that have no row yet. */
export const INTEGRATION_CONNECTION_STATUSES = [
  'not_connected',
  ...INTEGRATION_STATUSES,
  'coming_soon',
] as const;
export const integrationConnectionStatusSchema = z.enum(INTEGRATION_CONNECTION_STATUSES);
export type IntegrationConnectionStatus = z.infer<typeof integrationConnectionStatusSchema>;

// Stable codes, translated by the web app.
export const INTEGRATION_NOTES = [
  'official_api',
  'requires_account',
  'public_api',
  'public_channels',
  'apply_manual',
  'authorized_only',
  'docs_review',
] as const;
export const integrationNoteSchema = z.enum(INTEGRATION_NOTES);
export type IntegrationNote = z.infer<typeof integrationNoteSchema>;

/** What an adapter is planned to support; none of it works until the source is connected. */
export const integrationCapabilitiesSchema = z.object({
  search: z.boolean(),
  apply: z.boolean(),
  statusSync: z.boolean(),
});
export type IntegrationCapabilities = z.infer<typeof integrationCapabilitiesSchema>;

export const integrationInfoSchema = z.object({
  key: sourceKeySchema,
  status: integrationConnectionStatusSchema,
  plannedCapabilities: integrationCapabilitiesSchema,
  notes: z.array(integrationNoteSchema),
  connectedAt: z.iso.datetime().nullable(),
  lastSyncedAt: z.iso.datetime().nullable(),
});
export type IntegrationInfo = z.infer<typeof integrationInfoSchema>;
