import { describe, expect, it } from 'vitest';
import { overviewStatsSchema } from './overview.js';
import {
  applyVacancyUserStateUpdate,
  isApplicationInProgress,
  salarySchema,
  savedFromApplication,
  vacancyCompanySchema,
  vacancyRecommendationSchema,
  vacancySourceRefSchema,
  vacancyListQuerySchema,
  vacancyPageSchema,
  vacancyUserStateUpdateSchema,
} from './vacancy.js';

const metric = { value: 1, deltaPct: null };

describe('vacancy contracts', () => {
  it('accepts open salary ranges and rejects empty or inverted ones', () => {
    const base = { currency: 'RUB', period: 'month' } as const;
    expect(salarySchema.safeParse({ ...base, min: 150_000, max: null }).success).toBe(true);
    expect(salarySchema.safeParse({ ...base, min: null, max: 300_000 }).success).toBe(true);
    expect(salarySchema.safeParse({ ...base, min: null, max: null }).success).toBe(false);
    expect(salarySchema.safeParse({ ...base, min: 5, max: 4 }).success).toBe(false);
    expect(salarySchema.safeParse({ ...base, currency: 'rub', min: 1, max: 2 }).success).toBe(
      false,
    );
  });

  it('fills list query defaults and bounds the limit', () => {
    expect(vacancyListQuerySchema.parse({})).toEqual({
      tab: 'all',
      sources: [],
      workFormats: [],
      employmentTypes: [],
      skills: [],
      sort: 'relevance',
      limit: 12,
    });
    expect(vacancyListQuerySchema.safeParse({ limit: 500 }).success).toBe(false);
    expect(vacancyListQuerySchema.safeParse({ minScore: 101 }).success).toBe(false);
    expect(vacancyListQuerySchema.safeParse({ sources: ['monster'] }).success).toBe(false);
  });

  it('validates an empty page and user state updates', () => {
    expect(
      vacancyPageSchema.safeParse({
        items: [],
        nextCursor: null,
        total: 0,
        counts: { all: 0, saved: 0, ignored: 0 },
      }).success,
    ).toBe(true);
    expect(vacancyUserStateUpdateSchema.safeParse({ saved: true }).success).toBe(true);
    expect(vacancyUserStateUpdateSchema.safeParse({}).success).toBe(false);
    expect(vacancyUserStateUpdateSchema.safeParse({ applied: true }).success).toBe(false);
  });
});

describe('vacancy links and analysis', () => {
  it('accepts only http(s) source links and https logos', () => {
    const source = (url: string) =>
      vacancySourceRefSchema.safeParse({ key: 'hh', url, publishedAt: null }).success;
    expect(source('https://hh.ru/vacancy/1')).toBe(true);
    expect(source('javascript:alert(1)')).toBe(false);
    expect(source('data:text/html,hi')).toBe(false);
    const logo = (logoUrl: string) =>
      vacancyCompanySchema.safeParse({ name: 'A', logoUrl }).success;
    expect(logo('https://cdn.example.com/a.png')).toBe(true);
    expect(logo('http://cdn.example.com/a.png')).toBe(false);
    expect(logo('data:image/png;base64,AAAA')).toBe(false);
  });

  it('uses the master prompt recommendation values', () => {
    expect(vacancyRecommendationSchema.options).toEqual([
      'strong_match',
      'possible_match',
      'poor_match',
    ]);
    expect(vacancyRecommendationSchema.safeParse('apply').success).toBe(false);
  });
});

describe('vacancy user state', () => {
  const none = { saved: false, ignored: false, interesting: false };

  it('makes save and ignore mutually exclusive', () => {
    expect(applyVacancyUserStateUpdate({ ...none, saved: true }, { ignored: true })).toEqual({
      ...none,
      ignored: true,
    });
    expect(applyVacancyUserStateUpdate({ ...none, ignored: true }, { saved: true })).toEqual({
      ...none,
      saved: true,
    });
  });

  it('leaves other flags alone', () => {
    expect(applyVacancyUserStateUpdate({ ...none, saved: true }, { interesting: true })).toEqual({
      saved: true,
      ignored: false,
      interesting: true,
    });
    expect(applyVacancyUserStateUpdate({ ...none, saved: true }, { ignored: false })).toEqual({
      ...none,
      saved: true,
    });
  });

  it('takes "saved" from the application: only the board\'s "Saved" column counts', () => {
    expect(savedFromApplication('saved')).toBe(true);
    expect(savedFromApplication(null)).toBe(false);
    expect(savedFromApplication('discovered')).toBe(false);
    expect(savedFromApplication('applied')).toBe(false);
    expect(isApplicationInProgress('applied')).toBe(true);
    expect(isApplicationInProgress('withdrawn')).toBe(true);
    expect(isApplicationInProgress('saved')).toBe(false);
    expect(isApplicationInProgress('discovered')).toBe(false);
    expect(isApplicationInProgress(null)).toBe(false);
  });
});

describe('overview contracts', () => {
  it('keeps the conversion rate a fraction', () => {
    const stats = {
      periodDays: 7,
      found: metric,
      relevant: metric,
      applied: metric,
      awaitingResponse: metric,
      interviews: metric,
      offers: metric,
      rejections: metric,
      conversionRate: { value: 0.25, deltaPct: 3 },
    };
    expect(overviewStatsSchema.safeParse(stats).success).toBe(true);
    expect(
      overviewStatsSchema.safeParse({ ...stats, conversionRate: { value: 25, deltaPct: 3 } })
        .success,
    ).toBe(false);
  });
});
