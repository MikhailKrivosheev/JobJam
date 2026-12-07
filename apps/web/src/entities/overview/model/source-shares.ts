import type { SourceKey, SourceShare } from '@jobjam/shared';

export interface SourceSlice {
  key: SourceKey | 'other';
  count: number;
  /** 0..1 of the total. */
  share: number;
}

/** The biggest sources by count, the rest folded into "other" (the donut has five colors). */
export function toSourceSlices(shares: readonly SourceShare[], maxSlices = 5): SourceSlice[] {
  const total = shares.reduce((sum, share) => sum + share.count, 0);
  if (total === 0) return [];
  const sorted = shares.filter((s) => s.count > 0).sort((a, b) => b.count - a.count);
  const fold = sorted.length > maxSlices;
  const head = fold ? sorted.slice(0, maxSlices - 1) : sorted;
  const slices: SourceSlice[] = head.map((s) => ({
    key: s.source,
    count: s.count,
    share: s.count / total,
  }));
  if (fold) {
    const rest = sorted.slice(maxSlices - 1).reduce((sum, s) => sum + s.count, 0);
    slices.push({ key: 'other', count: rest, share: rest / total });
  }
  return slices;
}
