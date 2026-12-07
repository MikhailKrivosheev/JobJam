'use client';

import type { AutomationLogItem, AutomationLogKind } from '@jobjam/shared';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot, type StatusTone } from '@/shared/ui/status-dot';

export const LOG_KIND_TONE = {
  applied: 'success',
  assisted_pending: 'primary',
  skipped: 'warning',
  failed: 'danger',
} as const satisfies Record<AutomationLogKind, StatusTone>;

/** Rows of the mockup's "Recent Automation Activity": dot, text, time and a result pill. */
export function ActivityList({
  items,
  showSource = false,
}: {
  items: readonly AutomationLogItem[];
  showSource?: boolean;
}) {
  const t = useTranslations('automationLog');
  const tReason = useTranslations('automation.reason');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const sourceName = useSourceName();
  const percent = (score: number) => format.number(score / 100, { style: 'percent' });

  return (
    <ul className="flex flex-col divide-y divide-border-subtle">
      {items.map((item) => {
        const pill =
          item.kind === 'applied'
            ? item.score === null
              ? null
              : t('match', { score: percent(item.score) })
            : item.kind === 'assisted_pending'
              ? t('kind.assisted_pending')
              : item.reason
                ? tReason(item.reason)
                : t(`kind.${item.kind}`);
        return (
          <li key={item.id} className="flex items-center gap-3 py-3">
            <StatusDot tone={LOG_KIND_TONE[item.kind]} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
              <p className="min-w-0 flex-1 text-sm text-foreground/90">
                <span className="sr-only">{t(`kind.${item.kind}`)}: </span>
                {t(`text.${item.kind}`, {
                  title: item.vacancy.title,
                  company: item.vacancy.companyName,
                })}
                {item.kind === 'skipped' && item.score !== null && (
                  <span className="text-subtle">
                    {' '}
                    ({t('score', { score: percent(item.score) })})
                  </span>
                )}
                {showSource && (
                  <span className="text-subtle">
                    {' · '}
                    {t('via', { source: sourceName(item.source) })}
                  </span>
                )}
              </p>
              <time
                dateTime={item.at}
                className="shrink-0 text-xs text-subtle sm:w-20 sm:text-right"
              >
                {relativeTimeShort(format, locale, item.at, now)}
              </time>
            </div>
            {pill && (
              <span className="inline-flex h-7 shrink-0 items-center rounded-item border border-border-subtle px-2.5 text-xs whitespace-nowrap text-muted">
                {pill}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ActivityListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden className="flex flex-col divide-y divide-border-subtle">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 py-3.5">
          <Skeleton className="size-2 rounded-full" />
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}
