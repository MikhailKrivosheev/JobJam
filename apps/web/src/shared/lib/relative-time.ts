import type { Locale } from '@jobjam/shared';
import type { useFormatter } from 'next-intl';

type Formatter = Pick<ReturnType<typeof useFormatter>, 'relativeTime'>;

// CLDR's Russian "narrow" style is "-2 ч"; "short" reads like the English "2h ago".
const STYLE: Record<Locale, Intl.RelativeTimeFormatStyle> = { en: 'narrow', ru: 'short' };

/** Compact "2h ago" / "2 ч назад", as in the mockup lists and cards. */
export function relativeTimeShort(
  format: Formatter,
  locale: Locale,
  date: string | Date,
  now: Date,
): string {
  return format.relativeTime(new Date(date), { now, style: STYLE[locale] });
}
