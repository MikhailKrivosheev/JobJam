import {
  type Profile,
  timezoneSchema,
  updateProfileRequestSchema,
  type UpdateProfileRequest,
} from '@jobjam/shared';
import { z } from 'zod';

const fields = updateProfileRequestSchema.shape;

// Inputs hold strings; an empty one means "clear the field" (null) for the API.
const blankToNull = (value: string): string | null => (value.trim() === '' ? null : value);
const clearable = z.string().transform(blankToNull);

export const profileFormSchema = z.object({
  name: clearable.pipe(fields.name.unwrap()),
  headline: clearable.pipe(fields.headline.unwrap()),
  location: clearable.pipe(fields.location.unwrap()),
  about: clearable.pipe(fields.about.unwrap()),
  timezone: timezoneSchema,
});

export type ProfileFormValues = z.input<typeof profileFormSchema>;
export type ProfileFormOutput = z.output<typeof profileFormSchema>;
export type ProfileFormField = keyof ProfileFormValues;

export const PROFILE_FORM_FIELDS = [
  'name',
  'headline',
  'location',
  'about',
  'timezone',
] as const satisfies readonly ProfileFormField[];

export function toProfileFormValues(profile: Profile): ProfileFormValues {
  return {
    name: profile.name ?? '',
    headline: profile.headline ?? '',
    location: profile.location ?? '',
    about: profile.about ?? '',
    timezone: profile.timezone,
  };
}

/** Only changed fields are sent, so the audit log records what the user actually edited. */
export function buildProfileUpdate(
  values: ProfileFormOutput,
  dirty: Partial<Record<ProfileFormField, boolean | undefined>>,
): UpdateProfileRequest | null {
  const update: UpdateProfileRequest = {};
  for (const field of PROFILE_FORM_FIELDS) {
    if (!dirty[field]) continue;
    if (field === 'timezone') update.timezone = values.timezone;
    else update[field] = values[field];
  }
  return Object.keys(update).length > 0 ? update : null;
}
