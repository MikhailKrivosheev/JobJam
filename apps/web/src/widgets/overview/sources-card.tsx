'use client';

import { Blocks } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import { Pie, PieChart } from 'recharts';
import { useSourceShares } from '@/entities/overview/api/queries';
import { toSourceSlices } from '@/entities/overview/model/source-shares';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { type ChartConfig, ChartContainer } from '@/shared/ui/chart';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';

const SLICE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

export function SourcesCard() {
  const t = useTranslations('overview.sources');
  const format = useFormatter();
  const sourceName = useSourceName();
  const devState = useDevState();
  const query = useSourceShares();
  const state = resolveWidgetState(
    query,
    (shares) => shares.every((share) => share.count === 0),
    devState,
  );
  const slices = state.status === 'ready' ? toSourceSlices(state.data, SLICE_COLORS.length) : [];
  const config: ChartConfig = Object.fromEntries(
    slices.map((slice, i) => [
      slice.key,
      { label: sourceName(slice.key), color: SLICE_COLORS[i] ?? 'var(--chart-5)' },
    ]),
  );
  const percent = (share: number) => format.number(share, { style: 'percent' });

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 items-center">
        {state.status === 'loading' && (
          <div className="flex w-full items-center gap-6">
            <Skeleton className="size-40 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-3">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          </div>
        )}
        {state.status === 'error' && (
          <ErrorState
            className="w-full py-6"
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isRefetching}
          />
        )}
        {state.status === 'empty' && (
          <EmptyState
            icon={Blocks}
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            className="w-full py-8"
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/integrations">{t('connect')}</Link>
              </Button>
            }
          />
        )}
        {state.status === 'ready' && (
          <div className="flex w-full flex-col items-center gap-6 sm:flex-row lg:gap-8">
            <ChartContainer config={config} className="size-40 shrink-0" aria-hidden>
              <PieChart>
                <Pie
                  data={slices.map((slice) => ({ ...slice, fill: `var(--series-${slice.key})` }))}
                  dataKey="count"
                  nameKey="key"
                  innerRadius="62%"
                  outerRadius="100%"
                  paddingAngle={1.5}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                />
              </PieChart>
            </ChartContainer>
            <ul className="flex w-full min-w-0 flex-col gap-3" aria-label={t('title')}>
              {slices.map((slice) => (
                <li key={slice.key} className="flex items-center gap-2.5 text-sm">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: config[slice.key]?.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-foreground/90">
                    {sourceName(slice.key)}
                  </span>
                  <span className="text-muted tabular-nums">{percent(slice.share)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
