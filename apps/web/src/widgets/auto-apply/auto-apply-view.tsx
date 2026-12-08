'use client';

import { CircleOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAutomationSettings, useAutomationStatus } from '@/entities/automation/api/queries';
import { useIntegrations } from '@/entities/integration/api/queries';
import { useSearchProfiles } from '@/entities/search-profile/api/queries';
import {
  MasterSwitchCard,
  ModeCard,
  SourcesCard,
} from '@/features/automation-settings/automation-controls';
import { RulesCard } from '@/features/automation-settings/rules-card';
import { ApiError } from '@/shared/api/api-error';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { ActivityCard } from './activity-card';

// Column proportions of the mockup's Auto Apply screen (≈ 501 : 588 px at 1440).
const GRID = 'grid items-start gap-4 lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]';

function CardSkeleton({ rows }: { rows: number }) {
  return (
    <Card aria-hidden className="flex flex-col gap-4 p-5">
      <Skeleton className="h-5 w-40" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-9 w-full" />
      ))}
    </Card>
  );
}

export function AutoApplyView() {
  const t = useTranslations('autoApply');
  const tCommon = useTranslations('common');
  const devState = useDevState();
  const settings = useAutomationSettings();
  const status = useAutomationStatus();
  const integrations = useIntegrations();
  const profiles = useSearchProfiles();
  // A single settings record has no "empty": `?state=empty` previews the not-yet-available page.
  const state = resolveWidgetState(settings, () => false, devState);
  const notAvailable =
    state.status === 'empty' ||
    (settings.error instanceof ApiError && settings.error.code === 'NOT_FOUND');

  const header = (
    <PageHeader
      title={t('title')}
      subtitle={t('subtitle')}
      actions={
        state.status === 'ready' ? (
          <MasterSwitchCard settings={state.data} status={status.data} />
        ) : state.status === 'loading' ? (
          <Skeleton className="h-[72px] w-80 rounded-card" />
        ) : null
      }
      actionsClassName="max-sm:w-full"
    />
  );

  if (notAvailable) {
    return (
      <div className="flex flex-col gap-5">
        {header}
        <Card>
          <EmptyState
            icon={CircleOff}
            title={t('notAvailable.title')}
            description={t('notAvailable.description')}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {header}
      {state.status === 'loading' && (
        <div className={GRID}>
          <span className="sr-only">{tCommon('loading')}</span>
          <div className="flex flex-col gap-4">
            <CardSkeleton rows={3} />
            <CardSkeleton rows={8} />
          </div>
          <div className="flex flex-col gap-4">
            <CardSkeleton rows={4} />
            <CardSkeleton rows={4} />
          </div>
        </div>
      )}
      {state.status === 'error' && (
        <Card>
          <ErrorState
            onRetry={() => {
              void settings.refetch();
            }}
            retrying={settings.isRefetching}
          />
        </Card>
      )}
      {state.status === 'ready' && (
        <div className={GRID}>
          <div className="flex min-w-0 flex-col gap-4">
            <ModeCard settings={state.data} />
            <RulesCard settings={state.data} profiles={profiles.data} />
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <SourcesCard settings={state.data} integrations={integrations.data ?? []} />
            <ActivityCard />
          </div>
        </div>
      )}
    </div>
  );
}
