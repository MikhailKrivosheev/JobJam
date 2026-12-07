import { describe, expect, it } from 'vitest';
import { toSourceSlices } from './source-shares';

describe('toSourceSlices', () => {
  it('keeps the biggest sources and folds the rest into other', () => {
    const slices = toSourceSlices([
      { source: 'telegram', count: 15 },
      { source: 'hh', count: 42 },
      { source: 'habr', count: 24 },
      { source: 'greenhouse', count: 12 },
      { source: 'lever', count: 4 },
      { source: 'ashby', count: 3 },
    ]);
    expect(slices.map((s) => s.key)).toEqual(['hh', 'habr', 'telegram', 'greenhouse', 'other']);
    expect(slices.at(-1)?.count).toBe(7);
    expect(slices.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1);
  });

  it('does not fold when everything fits and skips empty input', () => {
    expect(toSourceSlices([{ source: 'hh', count: 1 }])).toEqual([
      { key: 'hh', count: 1, share: 1 },
    ]);
    expect(toSourceSlices([{ source: 'hh', count: 0 }])).toEqual([]);
  });
});
