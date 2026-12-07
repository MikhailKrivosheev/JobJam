'use client';

import type { AutomationActivityItem } from '@jobjam/shared';
import { Bot } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useAutomationActivity } from '@/entities/overview/api/queries';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot, type StatusTone } from '@/shared/ui/status-dot';

const LIMIT = 5;
const KIND_TONE = {
  applied: 'success',
  skipped: 'warning',
  failed: 'danger',
} as const satisfies Record<AutomationActivityItem['kind'], StatusTone>;

/** Modeled on "Recent Automation Activity" from the mockup's Auto Apply screen. */
export function AutomationCard() {
  const t = useTranslations('overview.automation');
  const tReason = useTranslations('automation.reason');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const devState = useDevState();
  const query = useAutomationActivity(LIMIT);
  const state = resolveWidgetState(query, (items) => items.length === 0, devState);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <div className="px-5 pb-4">
        {state.status === 'loading' && (
          <ul aria-hidden className="flex flex-col gap-4 py-2">
            {Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="flex items-center gap-3">
                <Skeleton className="size-2 rounded-full" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-5 w-24" />
              </li>
            ))}
          </ul>
        )}
        {state.status === 'error' && (
          <ErrorState
            className="py-6"
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isRefetching}
          />
        )}
        {state.status === 'empty' && (
          <EmptyState
            icon={Bot}
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            className="py-8"
          />
        )}
        {state.status === 'ready' && (
          <>
            <ul className="flex flex-col">
              {state.data.map((item) => {
                const values = { title: item.vacancy.title, company: item.vacancy.companyName };
                const score =
                  item.score === null
                    ? null
                    : format.number(item.score / 100, { style: 'percent' });
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border-subtle py-3 last:border-0"
                  >
                    <StatusDot tone={KIND_TONE[item.kind]} />
                    <Link
                      href={`/vacancies?vacancy=${encodeURIComponent(item.vacancy.id)}`}
                      className="focus-ring min-w-0 flex-1 rounded-item text-sm text-foreground/90 hover:text-foreground"
                    >
                      <span className="sr-only">{t(`kind.${item.kind}`)}: </span>
                      {t(item.kind, values)}
                    </Link>
                    <time dateTime={item.at} className="text-sm text-subtle">
                      {relativeTimeShort(format, locale, item.at, now)}
                    </time>
                    <Badge
                      variant={item.reason ? 'neutral' : 'tag'}
                      className="min-w-24 justify-center"
                    >
                      {item.reason ? tReason(item.reason) : score && t('match', { score })}
                    </Badge>
                  </li>
                );
              })}
            </ul>
            <Button asChild variant="outline" className="mt-3 w-full">
              <Link href="/auto-apply">{t('viewAll')}</Link>
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}
