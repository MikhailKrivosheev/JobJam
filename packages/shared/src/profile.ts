import { z } from 'zod';
import { displayNameSchema } from './auth.js';
import { localeSchema } from './enums.js';

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export const timezoneSchema = z
  .string()
  .min(1, { error: 'required' })
  .max(64, { error: 'too_long' })
  .refine(isValidTimeZone, { error: 'invalid_timezone' });

export const PROFILE_TEXT_LIMITS = { headline: 160, location: 120, about: 5000 } as const;

const optionalText = (max: number) =>
  z.string().trim().max(max, { error: 'too_long' }).nullable().optional();

export const profileSchema = z.object({
  userId: z.uuid(),
  email: z.email(),
  name: z.string().nullable(),
  headline: z.string().nullable(),
  location: z.string().nullable(),
  about: z.string().nullable(),
  locale: localeSchema,
  timezone: z.string(),
  updatedAt: z.iso.datetime(),
});
export type Profile = z.infer<typeof profileSchema>;

/** `null` clears a text field, a missing key leaves it unchanged. */
export const updateProfileRequestSchema = z
  .strictObject({
    name: displayNameSchema.nullable().optional(),
    headline: optionalText(PROFILE_TEXT_LIMITS.headline),
    location: optionalText(PROFILE_TEXT_LIMITS.location),
    about: optionalText(PROFILE_TEXT_LIMITS.about),
    locale: localeSchema.optional(),
    timezone: timezoneSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    error: 'empty_update',
  });
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;
