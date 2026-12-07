import { describe, expect, it } from 'vitest';
import { getInitials, hashToIndex } from './initials';

describe('getInitials', () => {
  it('takes the first and last word of the name', () => {
    expect(getInitials('Анна Петрова')).toBe('АП');
    expect(getInitials('jean-luc  picard')).toBe('JP');
    expect(getInitials('Madonna')).toBe('M');
  });

  it('falls back to the e-mail local part', () => {
    expect(getInitials(null, 'user@jobjam.com')).toBe('U');
    expect(getInitials('   ', '_mike@example.com')).toBe('M');
  });

  it('returns a placeholder when there is nothing to use', () => {
    expect(getInitials(undefined)).toBe('?');
    expect(getInitials('', '')).toBe('?');
  });
});

describe('hashToIndex', () => {
  it('is stable and stays in range', () => {
    expect(hashToIndex('Stripe', 4)).toBe(hashToIndex('Stripe', 4));
    for (const name of ['Stripe', 'Linear', 'Datadog', 'Ёлка']) {
      const index = hashToIndex(name, 4);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(4);
    }
    expect(hashToIndex('anything', 0)).toBe(0);
  });
});
