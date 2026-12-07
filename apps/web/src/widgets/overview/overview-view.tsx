'use client';

import { useTranslations } from 'next-intl';
import { useAgentStatus } from '@/entities/overview/api/queries';
import { PageHeader } from '@/shared/ui/page-header';
import { ActivityCard } from './activity-card';
import { AgentStatusPill } from './agent-status-pill';
import { AutomationCard } from './automation-card';
import { RecentVacanciesCard } from './recent-vacancies-card';
import { SourcesCard } from './sources-card';
import { OverviewExtraMetrics, OverviewStatCards } from './stats';

export function OverviewView({ name }: { name: string }) {
  const t = useTranslations('overview');
  const agent = useAgentStatus();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        className="mb-2 lg:mb-8"
        title={
          <>
            {t('welcome', { name })} <span aria-hidden>👋</span>
          </>
        }
        subtitle={agent.data?.enabled ? t('subtitleActive') : t('subtitle')}
        actions={<AgentStatusPill />}
      />
      <OverviewStatCards />
      <OverviewExtraMetrics />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <ActivityCard />
        <SourcesCard />
      </div>
      <RecentVacanciesCard />
      <AutomationCard />
    </div>
  );
}
