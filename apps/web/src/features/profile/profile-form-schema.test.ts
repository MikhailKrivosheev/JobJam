import type { Profile } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { buildProfileUpdate, profileFormSchema, toProfileFormValues } from './profile-form-schema';

const profile: Profile = {
  userId: '0195f3a0-0000-7000-8000-000000000001',
  email: 'user@example.com',
  name: 'Анна',
  headline: null,
  location: 'Москва',
  about: null,
  locale: 'ru',
  timezone: 'Europe/Moscow',
  updatedAt: '2026-11-24T10:00:00.000Z',
};

describe('profile form', () => {
  it('maps nullable profile fields to empty inputs', () => {
    expect(toProfileFormValues(profile)).toEqual({
      name: 'Анна',
      headline: '',
      location: 'Москва',
      about: '',
      timezone: 'Europe/Moscow',
    });
  });

  it('turns blank inputs into null and trims text', () => {
    const parsed = profileFormSchema.parse({
      name: '  ',
      headline: '  Frontend  ',
      location: '',
      about: '',
      timezone: 'UTC',
    });
    expect(parsed).toEqual({
      name: null,
      headline: 'Frontend',
      location: null,
      about: null,
      timezone: 'UTC',
    });
  });

  it('reports the shared translation keys', () => {
    const result = profileFormSchema.safeParse({
      name: 'a'.repeat(101),
      headline: '',
      location: '',
      about: '',
      timezone: 'Mars/Base',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([
      ['name', 'too_long'],
      ['timezone', 'invalid_timezone'],
    ]);
  });

  it('sends only changed fields, with cleared ones as null', () => {
    const values = profileFormSchema.parse({
      name: 'Анна',
      headline: 'Frontend',
      location: '',
      about: '',
      timezone: 'Europe/Moscow',
    });
    expect(buildProfileUpdate(values, { headline: true, location: true })).toEqual({
      headline: 'Frontend',
      location: null,
    });
    expect(buildProfileUpdate(values, {})).toBeNull();
  });
});
