import { type Locale, localeSchema } from '@jobjam/shared';

/** next-intl's conventional cookie name; the locale lives in a cookie, not in the URL. */
export const LOCALE_COOKIE = 'NEXT_LOCALE';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLocale(value: unknown): Locale | null {
  const result = localeSchema.safeParse(value);
  return result.success ? result.data : null;
}
