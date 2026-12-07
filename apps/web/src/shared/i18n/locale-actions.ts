'use server';

import { cookies } from 'next/headers';
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, parseLocale } from '@/shared/config/locale';

export async function setLocaleCookie(value: unknown): Promise<void> {
  const locale = parseLocale(value);
  if (!locale) throw new Error('Unsupported locale');
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: 'lax',
  });
}
