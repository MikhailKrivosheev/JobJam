import {
  activityPointSchema,
  automationActivityItemSchema,
  OVERVIEW_PERIODS,
  OVERVIEW_PERIOD_DAYS,
  overviewStatsSchema,
  sourceShareSchema,
  vacancyDetailsSchema,
  vacancyListItemSchema,
} from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { buildActivity, buildAutomationActivity, OVERVIEW_STATS, SOURCE_SHARES } from './overview';
import { buildVacancyFixtures, toListItem } from './vacancies';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const vacancies = buildVacancyFixtures(NOW);

describe('vacancy fixtures', () => {
  it('parse with the shared contracts', () => {
    for (const vacancy of vacancies) {
      expect(() => vacancyDetailsSchema.parse(vacancy)).not.toThrow();
      expect(() => vacancyListItemSchema.parse(toListItem(vacancy))).not.toThrow();
    }
  });

  it('cover the cases the UI has to handle', () => {
    expect(vacancies.length).toBeGreaterThanOrEqual(40);
    expect(new Set(vacancies.map((v) => v.id)).size).toBe(vacancies.length);
    const currencies = new Set(vacancies.flatMap((v) => (v.salary ? [v.salary.currency] : [])));
    expect([...currencies].sort()).toEqual(['EUR', 'RUB', 'USD']);
    expect(vacancies.some((v) => v.salary === null)).toBe(true);
    expect(vacancies.some((v) => v.salary?.max === null)).toBe(true);
    expect(vacancies.some((v) => v.match === null && v.analysis === null)).toBe(true);
    expect(vacancies.some((v) => v.sources.length > 1)).toBe(true);
    const scores = vacancies.flatMap((v) => (v.match ? [v.match.overallScore] : []));
    expect(Math.min(...scores)).toBeGreaterThanOrEqual(45);
    expect(Math.max(...scores)).toBeLessThanOrEqual(95);
  });
});

describe('overview fixtures', () => {
  it('parse with the shared contracts', () => {
    expect(() => overviewStatsSchema.parse(OVERVIEW_STATS)).not.toThrow();
    expect(() => sourceShareSchema.array().parse(SOURCE_SHARES)).not.toThrow();
    expect(() =>
      automationActivityItemSchema.array().parse(buildAutomationActivity(vacancies, NOW)),
    ).not.toThrow();
  });

  it('build one activity point per day, ending today', () => {
    for (const period of OVERVIEW_PERIODS) {
      const points = activityPointSchema.array().parse(buildActivity(period, NOW));
      expect(points).toHaveLength(OVERVIEW_PERIOD_DAYS[period]);
      expect(points.at(-1)?.date).toBe('2026-12-01');
    }
  });
});
