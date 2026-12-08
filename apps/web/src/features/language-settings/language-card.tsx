'use client';

import { LOCALES } from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { useLocaleSwitch } from '@/shared/i18n/use-locale-switch';
import { parseLocale } from '@/shared/config/locale';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

export function LanguageCard() {
  const t = useTranslations('settings.language');
  const tLocale = useTranslations('locale');
  const { locale, switchLocale, pending } = useLocaleSwitch({ persistToProfile: true });

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <FormField label={t('label')} className="max-w-xs">
          {(control) => (
            <Select
              value={locale}
              onValueChange={(value) => {
                const next = parseLocale(value);
                if (next && !pending) switchLocale(next);
              }}
            >
              {/* Not `disabled` while switching: focus returns to the trigger and must stay there. */}
              <SelectTrigger {...control} aria-busy={pending || undefined}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCALES.map((option) => (
                  <SelectItem key={option} value={option} lang={option}>
                    {tLocale(option)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      </CardContent>
    </Card>
  );
}
