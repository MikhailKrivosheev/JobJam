'use client';

import { OVERVIEW_PERIODS, type OverviewPeriod, overviewPeriodSchema } from '@jobjam/shared';
import { ChartNoAxesCombined } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';
import { useActivity } from '@/entities/overview/api/queries';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltipContent } from '@/shared/ui/chart';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';

const CHART_HEIGHT = 'h-56';

function parseDay(date: string): Date {
  // A calendar day, not an instant: noon UTC keeps it on the same date in every time zone.
  return new Date(`${date}T12:00:00Z`);
}

export function ActivityCard() {
  const t = useTranslations('overview.activity');
  const format = useFormatter();
  const devState = useDevState();
  // Used inside url(#…): keep only characters that are safe in a CSS/SVG reference.
  const gradientId = `activity${useId().replace(/[^\w-]/g, '')}`;
  const [period, setPeriod] = useState<OverviewPeriod>('7d');
  const query = useActivity(period);
  const state = resolveWidgetState(
    query,
    (points) => points.every((p) => p.discovered === 0 && p.applied === 0),
    devState,
  );

  const config: ChartConfig = {
    discovered: { label: t('discovered'), color: 'var(--chart-1)' },
    applied: { label: t('applied'), color: 'var(--chart-2)' },
  };
  const dayLabel = (value: string | number) =>
    format.dateTime(parseDay(String(value)), { day: 'numeric', month: 'short', timeZone: 'UTC' });

  return (
    <Card className="min-w-0">
      <CardHeader className="items-center">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle>{t('title')}</CardTitle>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {Object.entries(config).map(([key, { label, color }]) => (
              <li key={key} className="flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {label}
              </li>
            ))}
          </ul>
        </div>
        <CardAction>
          <Select
            value={period}
            onValueChange={(value) => {
              const next = overviewPeriodSchema.safeParse(value);
              if (next.success) setPeriod(next.data);
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label={t('periodLabel')}
              className="w-auto gap-2 border-transparent bg-surface-raised"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {OVERVIEW_PERIODS.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`period.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="pt-2 pb-3 pl-2">
        {state.status === 'loading' && <Skeleton className={`${CHART_HEIGHT} w-full`} />}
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
            icon={ChartNoAxesCombined}
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            className="py-8"
          />
        )}
        {state.status === 'ready' && (
          <ChartContainer
            config={config}
            className={CHART_HEIGHT}
            role="img"
            aria-label={t('summary', {
              discovered: state.data.reduce((sum, p) => sum + p.discovered, 0),
              applied: state.data.reduce((sum, p) => sum + p.applied, 0),
            })}
          >
            <AreaChart data={state.data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <defs>
                {(['discovered', 'applied'] as const).map((key) => (
                  <linearGradient key={key} id={`${gradientId}-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={`var(--series-${key})`}
                      stopOpacity={key === 'discovered' ? 0.35 : 0.18}
                    />
                    <stop offset="100%" stopColor={`var(--series-${key})`} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={dayLabel}
              />
              <YAxis
                width={36}
                tickLine={false}
                axisLine={false}
                tickMargin={4}
                allowDecimals={false}
                tickFormatter={(value: number) => format.number(value)}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={(props) => (
                  <ChartTooltipContent
                    active={props.active}
                    payload={props.payload}
                    label={props.label}
                    config={config}
                    labelFormatter={dayLabel}
                    valueFormatter={(value) => format.number(value)}
                  />
                )}
              />
              <Area
                type="monotone"
                dataKey="applied"
                stroke="var(--series-applied)"
                strokeWidth={1.5}
                fill={`url(#${gradientId}-applied)`}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="discovered"
                stroke="var(--series-discovered)"
                strokeWidth={2}
                fill={`url(#${gradientId}-discovered)`}
                dot={
                  period === '7d'
                    ? { r: 2.5, strokeWidth: 0, fill: 'var(--series-discovered)' }
                    : false
                }
                activeDot={{ r: 4, strokeWidth: 0 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
