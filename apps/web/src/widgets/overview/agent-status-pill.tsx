'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useAgentStatus } from '@/entities/overview/api/queries';
import { cn } from '@/shared/lib/cn';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot } from '@/shared/ui/status-dot';
import { Tooltip } from '@/shared/ui/tooltip';

export function AgentStatusPill() {
  const t = useTranslations('overview.agent');
  const tMode = useTranslations('automation.mode');
  const agent = useAgentStatus();

  if (agent.isPending) return <Skeleton className="h-12 w-40" />;
  // The pill is a shortcut, not a data widget: without status it simply is not shown.
  if (agent.isError) return null;
  const { enabled, mode } = agent.data;
  return (
    <Tooltip content={t('mode', { mode: tMode(mode) })}>
      <Link
        href="/auto-apply"
        className="focus-ring inline-flex h-12 items-center gap-2.5 rounded-control border border-border-subtle bg-surface px-5 text-base transition-colors hover:border-border hover:bg-surface-hover/60"
      >
        <StatusDot tone={enabled ? 'success' : 'neutral'} />
        <span>
          {t('label')}{' '}
          <span className={cn('font-medium', enabled ? 'text-success' : 'text-muted')}>
            {enabled ? t('on') : t('off')}
          </span>
        </span>
      </Link>
    </Tooltip>
  );
}
