'use client';

import { LOCALES, type Locale, profileSchema } from '@jobjam/shared';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';
import { apiRequest } from '@/shared/api/client';
import { cn } from '@/shared/lib/cn';
import { setLocaleCookie } from './actions';

interface LocaleSwitcherProps {
  persistToProfile?: boolean;
}

export function LocaleSwitcher({ persistToProfile = false }: LocaleSwitcherProps) {
  const t = useTranslations('locale');
  const current = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function select(locale: Locale) {
    if (locale === current) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await setLocaleCookie(locale);
        if (persistToProfile) {
          await apiRequest('/me/profile', {
            method: 'PATCH',
            body: { locale },
            schema: profileSchema,
          });
        }
        router.refresh();
      } catch (error) {
        console.error('Locale switch failed', error);
        setFailed(true);
      }
    });
  }

  return (
    <div
      role="group"
      aria-label={t('label')}
      aria-busy={pending || undefined}
      className={cn(
        'inline-flex rounded-control border bg-surface p-0.5',
        failed ? 'border-danger' : 'border-border',
      )}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          title={t(locale)}
          aria-pressed={locale === current}
          disabled={pending}
          onClick={() => {
            select(locale);
          }}
          className={cn(
            'rounded-[calc(var(--radius-control)-2px)] px-2.5 py-1 text-xs font-medium uppercase transition-colors',
            locale === current
              ? 'bg-primary text-primary-foreground'
              : 'text-muted hover:text-foreground',
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
