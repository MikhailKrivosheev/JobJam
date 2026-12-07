'use client';

import type { IntegrationCapabilities, IntegrationInfo } from '@jobjam/shared';
import { Info, Plug } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useIntegrations } from '@/entities/integration/api/queries';
import { SourceMark } from '@/entities/integration/ui/source-mark';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DisabledFeature } from '@/shared/ui/disabled-feature';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot, type StatusTone } from '@/shared/ui/status-dot';

const CAPABILITIES = [
  'search',
  'apply',
  'statusSync',
] as const satisfies readonly (keyof IntegrationCapabilities)[];

const STATUS_TONE = {
  not_connected: 'neutral',
  connected: 'success',
  expired: 'warning',
  revoked: 'warning',
  error: 'danger',
  coming_soon: 'info',
} as const satisfies Record<IntegrationInfo['status'], StatusTone>;

function IntegrationCard({ integration }: { integration: IntegrationInfo }) {
  const t = useTranslations('integrations');
  const sourceName = useSourceName();
  const name = sourceName(integration.key);
  const planned = CAPABILITIES.filter((key) => integration.plannedCapabilities[key]);
  const labelId = useId();

  return (
    <Card className="gap-4 p-5">
      <div className="flex items-start gap-3.5">
        <SourceMark source={integration.key} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-lg font-semibold">{name}</h3>
          <p className="text-sm text-muted">{t(`description.${integration.key}`)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span id={labelId} className="text-xs text-subtle">
          {t('planned')}
        </span>
        <ul aria-labelledby={labelId} className="flex flex-wrap gap-1.5">
          {planned.map((key) => (
            <li key={key}>
              <Badge variant="neutral" className="border-dashed">
                {t(`capabilities.${key}`)}
              </Badge>
            </li>
          ))}
        </ul>
      </div>

      {integration.notes.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {integration.notes.map((note) => (
            <li key={note} className="flex gap-2">
              <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-subtle" />
              {t(`notes.${note}`)}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <span className="inline-flex items-center gap-2 text-sm text-muted">
          <StatusDot tone={STATUS_TONE[integration.status]} />
          {t(`status.${integration.status}`)}
        </span>
        <DisabledFeature>
          {(props) => (
            <Button
              variant="outline"
              size="sm"
              aria-label={t('connectLabel', { source: name })}
              {...props}
            >
              <Plug aria-hidden />
              {t('connect')}
            </Button>
          )}
        </DisabledFeature>
      </div>
    </Card>
  );
}

function Group({ title, items }: { title: string; items: readonly IntegrationInfo[] }) {
  if (items.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold text-muted">{title}</h2>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((integration) => (
          <li key={integration.key} className="flex min-w-0 flex-col [&>section]:flex-1">
            <IntegrationCard integration={integration} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function IntegrationsView() {
  const t = useTranslations('integrations');
  const tCommon = useTranslations('common');
  const devState = useDevState();
  const query = useIntegrations();
  const state = resolveWidgetState(query, (data) => data.length === 0, devState);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <p className="flex items-start gap-2.5 rounded-card border border-info/25 bg-info/8 px-4 py-3 text-base text-foreground/90">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-info" />
        {t('notice')}
      </p>

      {state.status === 'loading' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy>
          <span className="sr-only">{tCommon('loading')}</span>
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index} aria-hidden className="gap-4 p-5">
              <Skeleton className="size-10" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </Card>
          ))}
        </div>
      )}
      {state.status === 'error' && (
        <Card>
          <ErrorState
            onRetry={() => {
              void query.refetch();
            }}
          />
        </Card>
      )}
      {state.status === 'empty' && (
        <Card>
          <EmptyState icon={Plug} title={t('title')} description={t('notice')} />
        </Card>
      )}
      {state.status === 'ready' && (
        <>
          <Group
            title={t('groups.available')}
            items={state.data.filter((integration) => integration.status !== 'coming_soon')}
          />
          <Group
            title={t('groups.soon')}
            items={state.data.filter((integration) => integration.status === 'coming_soon')}
          />
        </>
      )}
    </div>
  );
}
