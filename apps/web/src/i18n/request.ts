import { DEFAULT_LOCALE } from '@jobjam/shared';
import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { LOCALE_COOKIE, parseLocale } from '@/shared/config/locale';
import en from '../../messages/en.json';
import ru from '../../messages/ru.json';

const MESSAGES = { ru, en } as const;

export default getRequestConfig(async () => {
  const store = await cookies();
  const locale = parseLocale(store.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE;
  return { locale, messages: MESSAGES[locale] };
});
