import { describe, expect, it } from 'vitest';
import { RECOMMENDATION_TONE, ringFills, scoreTone } from './score';

describe('scoreTone', () => {
  it('maps score bands', () => {
    expect(scoreTone(92)).toBe('high');
    expect(scoreTone(70)).toBe('high');
    expect(scoreTone(69)).toBe('medium');
    expect(scoreTone(50)).toBe('medium');
    expect(scoreTone(49)).toBe('low');
  });

  it('maps recommendations to badge tones', () => {
    expect(RECOMMENDATION_TONE.strong_match).toBe('success');
    expect(RECOMMENDATION_TONE.possible_match).toBe('warning');
    expect(RECOMMENDATION_TONE.poor_match).toBe('neutral');
  });
});

describe('ringFills', () => {
  it('fills rings in order with a partial last one', () => {
    expect(ringFills(88, 4)).toEqual([1, 1, 1, 0.52]);
    expect(ringFills(78, 4)).toEqual([1, 1, 1, 0.12]);
    expect(ringFills(92, 5)).toEqual([1, 1, 1, 1, 0.6]);
    expect(ringFills(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(ringFills(140, 4)).toEqual([1, 1, 1, 1]);
  });
});
