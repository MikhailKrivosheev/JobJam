import { describe, expect, it } from 'vitest';
import { isInactive } from './button';

describe('isInactive', () => {
  it('treats busy and aria-disabled buttons as inactive, keeping them focusable', () => {
    expect(isInactive(true, undefined)).toBe(true);
    expect(isInactive(false, true)).toBe(true);
    expect(isInactive(false, 'true')).toBe(true);
    expect(isInactive(false, false)).toBe(false);
    expect(isInactive(false, undefined)).toBe(false);
  });
});
