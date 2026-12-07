import { DEFAULT_LOCALE, type Locale } from '@jobjam/shared';
import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LOCALE_COOKIE, parseLocale } from '@/shared/config/locale';
import en from '../../messages/en.json';
import ru from '../../messages/ru.json';

// `satisfies` makes a key missing from en.json (compared with ru.json) a type error.
const MESSAGES = { ru, en } satisfies Record<Locale, typeof ru>;

export default getRequestConfig(async () => {
  const store = await cookies();
  const locale = parseLocale(store.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE;
  return { locale, messages: MESSAGES[locale] };
});
