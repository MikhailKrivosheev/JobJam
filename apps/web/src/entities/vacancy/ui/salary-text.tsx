'use client';

import type { Salary } from '@jobjam/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { formatSalaryAmount } from '../model/salary';

export function useSalaryText(): (salary: Salary | null) => string | null {
  const t = useTranslations('vacancy.salary');
  const locale = useLocale();
  return useCallback(
    (salary) => {
      if (!salary) return null;
      const { kind, text } = formatSalaryAmount(salary, locale);
      const amount =
        kind === 'from'
          ? t('from', { amount: text })
          : kind === 'to'
            ? t('to', { amount: text })
            : text;
      return t(`period.${salary.period}`, { amount });
    },
    [locale, t],
  );
}
