import { describe, expect, it } from 'vitest';
import { profileFormSchema, toProfileFormValues } from './profile-form-schema';

const valid = { ...toProfileFormValues(null), name: 'React', technologies: ['React'] };

function errors(values: unknown) {
  const result = profileFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}:${i.message}`);
}

describe('search profile form', () => {
  it('turns salary text into numbers and drops the currency without a salary', () => {
    expect(profileFormSchema.parse(valid)).toMatchObject({
      salaryMin: null,
      salaryMax: null,
      currency: null,
    });
    expect(
      profileFormSchema.parse({ ...valid, salaryMin: '200000', currency: 'USD' }),
    ).toMatchObject({ salaryMin: 200_000, salaryMax: null, currency: 'USD' });
  });

  it('reports the required name and search terms on their fields', () => {
    expect(errors({ ...valid, name: ' ', technologies: [] })).toEqual([
      'name:required',
      'titles:search_terms_required',
    ]);
  });

  it('reports an inverted salary range on the maximum and bad numbers on their field', () => {
    expect(errors({ ...valid, salaryMin: '300', salaryMax: '200' })).toEqual([
      'salaryMax:salary_range',
    ]);
    expect(errors({ ...valid, salaryMin: '-1' })).toEqual(['salaryMin:invalid']);
  });

  it('round-trips an existing profile', () => {
    const profile = {
      ...profileFormSchema.parse({ ...valid, salaryMin: '1', salaryMax: '2' }),
      id: '01938a50-0000-7000-8000-000000000001',
      status: 'active' as const,
      lastRunAt: null,
      foundCount: 0,
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    expect(toProfileFormValues(profile)).toMatchObject({ salaryMin: '1', salaryMax: '2' });
    expect(profileFormSchema.parse(toProfileFormValues(profile)).salaryMax).toBe(2);
  });
});
