import { createFormatter } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { relativeTimeShort } from './relative-time';

const now = new Date('2026-12-01T12:00:00Z');
const plain = (value: string) => value.replace(/[  ]/g, ' ');

describe('relativeTimeShort', () => {
  it('picks the unit and uses the compact style per locale', () => {
    const en = createFormatter({ locale: 'en' });
    const ru = createFormatter({ locale: 'ru' });
    expect(plain(relativeTimeShort(en, 'en', '2026-12-01T10:00:00Z', now))).toBe('2h ago');
    expect(plain(relativeTimeShort(ru, 'ru', '2026-12-01T10:00:00Z', now))).toBe('2 ч назад');
    expect(plain(relativeTimeShort(en, 'en', '2026-11-28T12:00:00Z', now))).toBe('3d ago');
    expect(plain(relativeTimeShort(ru, 'ru', new Date('2026-12-01T11:55:00Z'), now))).toBe(
      '5 мин. назад',
    );
    expect(plain(relativeTimeShort(ru, 'ru', '2026-11-28T12:00:00Z', now))).toBe('3 дн. назад');
  });

  it('never shows a moment that is a few seconds ahead of the ticking clock as future', () => {
    const ru = createFormatter({ locale: 'ru' });
    const soon = '2026-12-01T12:00:06Z';
    expect(plain(relativeTimeShort(ru, 'ru', soon, now))).not.toMatch(/через/);
  });
});
