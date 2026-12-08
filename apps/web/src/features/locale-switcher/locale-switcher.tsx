'use client';

import { LOCALES } from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { useLocaleSwitch } from '@/shared/i18n/use-locale-switch';

/** Compact ru/en toggle for signed-out pages (cookie only, no profile to update). */
export function LocaleSwitcher() {
  const t = useTranslations('locale');
  const { locale: current, switchLocale, pending } = useLocaleSwitch({ persistToProfile: false });

  return (
    <div
      role="group"
      aria-label={t('label')}
      aria-busy={pending || undefined}
      className="inline-flex gap-0.5 rounded-control border border-border bg-surface p-0.5"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          title={t(locale)}
          aria-pressed={locale === current}
          // Not `disabled`: the pressed button would drop keyboard focus to <body>.
          aria-disabled={pending || undefined}
          onClick={() => {
            if (!pending) switchLocale(locale);
          }}
          className={cn(
            'focus-ring rounded-item px-2.5 py-1 text-xs font-medium uppercase transition-colors aria-disabled:opacity-60',
            locale === current
              ? 'bg-surface-hover text-foreground'
              : 'text-muted hover:text-foreground',
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
