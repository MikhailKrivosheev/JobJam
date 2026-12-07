import { describe, expect, it } from 'vitest';
import { getTimezoneOptions } from './timezones';

describe('getTimezoneOptions', () => {
  const at = new Date('2026-01-15T12:00:00Z');

  it('labels zones with their UTC offset and sorts by it', () => {
    const options = getTimezoneOptions(undefined, at);
    const moscow = options.find((option) => option.value === 'Europe/Moscow');
    expect(moscow?.label).toBe('Europe/Moscow (UTC+03:00)');
    const offsets = options.map((option) => option.offsetMinutes);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
  });

  it('always offers UTC and keeps a saved zone', () => {
    const values = getTimezoneOptions('Etc/GMT+5', at).map((option) => option.value);
    expect(values).toContain('UTC');
    expect(values).toContain('Etc/GMT+5');
  });
});
