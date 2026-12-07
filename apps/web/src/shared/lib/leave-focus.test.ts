import { describe, expect, it } from 'vitest';
import { cancelLeave, nearestAvailable, planLeave, settleLeave } from './leave-focus';

const order = ['a', 'b', 'c'];

describe('leave focus', () => {
  it('plans the next card, else the previous one', () => {
    expect(planLeave(order, 'b')).toEqual({ leaving: 'b', next: 'c' });
    expect(planLeave(order, 'c')).toEqual({ leaving: 'c', next: 'b' });
    expect(planLeave(['a'], 'a')).toEqual({ leaving: 'a', next: null });
  });

  it('settles only once the card is gone', () => {
    const pending = planLeave(order, 'b');
    expect(settleLeave(pending, order)).toBeNull();
    expect(settleLeave(pending, ['a', 'c'])).toEqual({ next: 'c' });
  });

  it('drops the pending move when the mark fails, so a later list change keeps focus', () => {
    const pending = planLeave(order, 'b');
    const afterFailure = cancelLeave(pending, 'b');
    expect(afterFailure).toBeNull();
    // Another tab or filter: "b" is absent, but nothing must move focus now.
    expect(settleLeave(afterFailure, ['x', 'y'])).toBeNull();
  });

  it('keeps a pending move of another card', () => {
    const pending = planLeave(order, 'b');
    expect(cancelLeave(pending, 'a')).toBe(pending);
  });

  it('finds the nearest card still on screen after the details panel closes', () => {
    const mounted = new Set(['a', 'c']);
    expect(nearestAvailable(order, 'b', (id) => mounted.has(id))).toBe('c');
    expect(nearestAvailable(order, 'c', (id) => id === 'a')).toBe('a');
    expect(nearestAvailable(order, 'z', () => true)).toBeNull();
  });
});
