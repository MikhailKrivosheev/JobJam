import type { Salary } from '@jobjam/shared';

export type SalaryAmountKind = 'range' | 'exact' | 'from' | 'to';

export interface SalaryAmount {
  kind: SalaryAmountKind;
  text: string;
}

function currencyFormat(locale: string, currency: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  });
}

/** The amount only; the caller adds "from" / "up to" and the period from its messages. */
export function formatSalaryAmount(salary: Salary, locale: string): SalaryAmount {
  const format = currencyFormat(locale, salary.currency);
  const { min, max } = salary;
  if (min !== null && max !== null) {
    return min === max
      ? { kind: 'exact', text: format.format(min) }
      : { kind: 'range', text: format.formatRange(min, max) };
  }
  if (min !== null) return { kind: 'from', text: format.format(min) };
  // The contract guarantees at least one bound.
  return { kind: 'to', text: format.format(max ?? 0) };
}
