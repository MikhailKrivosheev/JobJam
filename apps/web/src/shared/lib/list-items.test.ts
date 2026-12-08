import { describe, expect, it } from 'vitest';
import { addChips, focusAfterRemoval } from './list-items';

const limits = { max: 4, maxLength: 10 };

describe('addChips', () => {
  it('splits by commas, trims and skips blanks', () => {
    expect(addChips([], ' React, , Vue ,', limits)).toEqual(['React', 'Vue']);
  });

  it('ignores case-insensitive duplicates', () => {
    expect(addChips(['React'], 'react, REACT, Go', limits)).toEqual(['React', 'Go']);
  });

  it('stops at the item limit and cuts long entries', () => {
    expect(addChips(['a', 'b', 'c'], 'd, e', limits)).toEqual(['a', 'b', 'c', 'd']);
    expect(addChips([], 'TypeScriptAndMore', limits)).toEqual(['TypeScript']);
  });
});

describe('focusAfterRemoval', () => {
  it('moves to the chip that took the place, else the previous one, else the field', () => {
    expect(focusAfterRemoval(0, 2)).toBe(0);
    expect(focusAfterRemoval(2, 2)).toBe(1);
    expect(focusAfterRemoval(0, 0)).toBe('input');
  });
});
