import type { Salary } from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { formatSalaryAmount } from './salary';

// Intl uses non-breaking and narrow spaces; compare with plain ones.
const plain = (value: string) => value.replace(/[  ]/g, ' ');
const salary = (min: number | null, max: number | null, currency = 'USD'): Salary => ({
  min,
  max,
  currency,
  period: 'month',
});

describe('formatSalaryAmount', () => {
  it('formats ranges per locale and currency', () => {
    const usd = formatSalaryAmount(salary(4000, 6000), 'en');
    expect(usd.kind).toBe('range');
    expect(plain(usd.text)).toBe('$4,000 – $6,000');
    expect(plain(formatSalaryAmount(salary(250_000, 330_000, 'RUB'), 'ru').text)).toBe(
      '250 000–330 000 ₽',
    );
    expect(plain(formatSalaryAmount(salary(60_000, 80_000, 'EUR'), 'en').text)).toBe(
      '€60,000 – €80,000',
    );
  });

  it('handles open and single-value ranges', () => {
    expect(formatSalaryAmount(salary(150_000, null, 'RUB'), 'ru')).toMatchObject({ kind: 'from' });
    expect(plain(formatSalaryAmount(salary(150_000, null, 'RUB'), 'ru').text)).toBe('150 000 ₽');
    expect(formatSalaryAmount(salary(null, 5000), 'en')).toEqual({ kind: 'to', text: '$5,000' });
    expect(formatSalaryAmount(salary(5000, 5000), 'en')).toEqual({ kind: 'exact', text: '$5,000' });
  });
});
