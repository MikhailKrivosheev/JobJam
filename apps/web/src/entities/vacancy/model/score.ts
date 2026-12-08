import type { VacancyRecommendation } from '@jobjam/shared';

export type ScoreTone = 'high' | 'medium' | 'low';

export function scoreTone(score: number): ScoreTone {
  if (score >= 70) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

export const RECOMMENDATION_TONE = {
  strong_match: 'success',
  possible_match: 'warning',
  poor_match: 'neutral',
} as const satisfies Record<VacancyRecommendation, 'success' | 'warning' | 'neutral'>;

/** How full each of `count` rings is (0..1) for a 0..100 score: 88 over 4 rings → 1, 1, 1, 0.52. */
export function ringFills(score: number, count: number): number[] {
  const perRing = 100 / count;
  const clamped = Math.max(0, Math.min(100, score));
  return Array.from({ length: count }, (_, i) => {
    const rest = clamped - i * perRing;
    return Math.round(Math.max(0, Math.min(1, rest / perRing)) * 100) / 100;
  });
}
