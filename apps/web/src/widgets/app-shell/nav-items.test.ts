import { describe, expect, it } from 'vitest';
import { isNavItemActive, NAV_ITEMS } from './nav-items';

describe('isNavItemActive', () => {
  it('matches the overview only on the root path', () => {
    expect(isNavItemActive('/', '/')).toBe(true);
    expect(isNavItemActive('/vacancies', '/')).toBe(false);
  });

  it('matches a section and its nested routes', () => {
    expect(isNavItemActive('/vacancies', '/vacancies')).toBe(true);
    expect(isNavItemActive('/vacancies/42', '/vacancies')).toBe(true);
    expect(isNavItemActive('/vacancies/', '/vacancies')).toBe(true);
  });

  it('does not match a section that only shares a prefix', () => {
    expect(isNavItemActive('/settings-old', '/settings')).toBe(false);
    expect(isNavItemActive('/auto-apply', '/applications')).toBe(false);
  });

  it('marks exactly one item active for every nav route', () => {
    for (const item of NAV_ITEMS) {
      const active = NAV_ITEMS.filter((other) => isNavItemActive(item.href, other.href));
      expect(active.map((other) => other.key)).toEqual([item.key]);
    }
  });
});
