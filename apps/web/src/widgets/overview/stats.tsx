'use client';

import type { OverviewMetric, OverviewMetricKey, OverviewStats } from '@jobjam/shared';
import { CalendarCheck, type LucideIcon, ScanSearch, Send, Target } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useOverviewStats } from '@/entities/overview/api/queries';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/card';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatCard, StatCardSkeleton } from '@/shared/ui/stat-card';

/** Which direction of change is good news for the metric. */
type Direction = 'up' | 'down' | 'none';

const MAIN: readonly { key: OverviewMetricKey; icon: LucideIcon }[] = [
  { key: 'found', icon: ScanSearch },
  { key: 'relevant', icon: Target },
  { key: 'applied', icon: Send },
  { key: 'interviews', icon: CalendarCheck },
];

const EXTRA: readonly { key: OverviewMetricKey; direction: Direction }[] = [
  { key: 'awaitingResponse', direction: 'none' },
  { key: 'offers', direction: 'up' },
  { key: 'rejections', direction: 'down' },
  { key: 'conversionRate', direction: 'up' },
];

function deltaTone(metric: OverviewMetric, direction: Direction) {
  if (metric.deltaPct === null || metric.deltaPct === 0 || direction === 'none') return 'neutral';
  return metric.deltaPct > 0 === (direction === 'up') ? 'positive' : 'negative';
}

const TONE_TEXT = {
  positive: 'text-success',
  negative: 'text-danger',
  neutral: 'text-muted',
} as const;

function isEmpty(stats: OverviewStats): boolean {
  return stats.found.value === 0 && stats.applied.value === 0;
}

function useMetricText() {
  const format = useFormatter();
  return {
    value: (key: OverviewMetricKey, metric: OverviewMetric) =>
      key === 'conversionRate'
        ? format.number(metric.value, { style: 'percent', maximumFractionDigits: 1 })
        : format.number(metric.value),
    delta: (metric: OverviewMetric) =>
      metric.deltaPct === null
        ? undefined
        : format.number(metric.deltaPct / 100, { style: 'percent', signDisplay: 'exceptZero' }),
  };
}

export function OverviewStatCards() {
  const t = useTranslations('overview.stats');
  const devState = useDevState();
  const query = useOverviewStats();
  const state = resolveWidgetState(query, isEmpty, devState);
  const text = useMetricText();

  if (state.status === 'loading') {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {MAIN.map(({ key }) => (
          <StatCardSkeleton key={key} className="p-4 sm:p-5" />
        ))}
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <Card>
        <ErrorState
          title={t('errorTitle')}
          onRetry={() => {
            void query.refetch();
          }}
          retrying={query.isRefetching}
        />
      </Card>
    );
  }
  const stats = state.status === 'ready' ? state.data : null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {MAIN.map(({ key, icon }) => {
        const metric = stats?.[key];
        const delta = metric ? text.delta(metric) : undefined;
        return (
          <StatCard
            key={key}
            className="p-4 sm:p-5"
            label={t(key)}
            icon={icon}
            value={metric ? text.value(key, metric) : '—'}
            delta={delta}
            deltaTone={metric ? deltaTone(metric, 'up') : 'neutral'}
            hint={
              stats
                ? delta
                  ? t('vsPrevious', { days: stats.periodDays })
                  : t('noBase')
                : t('noData')
            }
          />
        );
      })}
    </div>
  );
}

/** §4.1 metrics the mockup has no room for: one compact strip under the main cards. */
export function OverviewExtraMetrics() {
  const t = useTranslations('overview.stats');
  const devState = useDevState();
  const query = useOverviewStats();
  const state = resolveWidgetState(query, isEmpty, devState);
  const text = useMetricText();

  // Errors are reported once, by the main cards above.
  if (state.status === 'error') return null;
  const stats = state.status === 'ready' ? state.data : null;

  return (
    <Card className="grid grid-cols-2 lg:grid-cols-4">
      {EXTRA.map(({ key, direction }, index) => {
        const metric = stats?.[key];
        const delta = metric ? text.delta(metric) : undefined;
        return (
          <div
            key={key}
            className={cn(
              'flex min-w-0 flex-col gap-1 border-border-subtle px-5 py-3.5',
              index % 2 === 1 && 'border-l',
              index >= 2 && 'border-t lg:border-t-0',
              index === 2 && 'lg:border-l',
            )}
          >
            <span className="line-clamp-2 text-sm text-muted">{t(key)}</span>
            {state.status === 'loading' ? (
              <Skeleton className="h-6 w-16" />
            ) : (
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xl font-semibold tabular-nums">
                  {metric ? text.value(key, metric) : '—'}
                </span>
                {metric && delta && (
                  <span
                    className={cn('text-xs font-medium', TONE_TEXT[deltaTone(metric, direction)])}
                  >
                    {delta}
                  </span>
                )}
              </span>
            )}
          </div>
        );
      })}
    </Card>
  );
}
