import { APPLICATION_STATUSES } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { groupByStatus } from './board';
import { testItem } from './test-items.test-utils';

describe('groupByStatus', () => {
  it('returns all ten columns in pipeline order, empty ones included', () => {
    const columns = groupByStatus([testItem(1, { status: 'offer' })]);
    expect(columns.map((c) => c.status)).toEqual([...APPLICATION_STATUSES]);
    expect(columns).toHaveLength(10);
    expect(columns.filter((c) => c.items.length > 0).map((c) => c.status)).toEqual(['offer']);
  });

  it('counts per column and puts the latest move on top', () => {
    const items = [
      testItem(1, { status: 'applied', statusChangedAt: '2026-12-01T08:00:00.000Z' }),
      testItem(2, { status: 'applied', statusChangedAt: '2026-12-01T09:00:00.000Z' }),
      testItem(3, { status: 'interview' }),
    ];
    const columns = groupByStatus(items);
    const applied = columns.find((c) => c.status === 'applied');
    expect(applied?.items.map((i) => i.id)).toEqual([items[1]?.id, items[0]?.id]);
    const counts = Object.fromEntries(columns.map((c) => [c.status, c.items.length]));
    expect(counts).toMatchObject({ applied: 2, interview: 1, offer: 0 });
    expect(columns.reduce((sum, c) => sum + c.items.length, 0)).toBe(items.length);
  });
});
