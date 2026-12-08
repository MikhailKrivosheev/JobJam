'use client';

import type { ApplicationStatus, StatusChangeSource } from '@jobjam/shared';
import { BadgeCheck, Bot } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { StatusDot } from '@/shared/ui/status-dot';
import { Tooltip } from '@/shared/ui/tooltip';
import { STATUS_TONE } from '../model/status';

export function ApplicationStatusLabel({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  const t = useTranslations('application.status');
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <StatusDot tone={STATUS_TONE[status]} />
      {t(status)}
    </span>
  );
}

const SOURCE_ICONS = { verified: BadgeCheck, system: Bot } as const;

/**
 * Verified and agent-set statuses get an icon with the reason as tooltip and accessible name;
 * manual ones need no marker unless `showManual`.
 */
export function StatusSourceMarker({
  source,
  showManual = false,
  withText = false,
}: {
  source: StatusChangeSource;
  showManual?: boolean;
  withText?: boolean;
}) {
  const t = useTranslations('application.statusSource');
  if (source === 'manual') {
    return showManual ? <span className="text-xs text-subtle">{t('manual')}</span> : null;
  }
  const Icon = SOURCE_ICONS[source];
  const tone = source === 'verified' ? 'text-success' : 'text-primary-text';
  if (withText) {
    return (
      <span className={cn('inline-flex items-center gap-1 text-xs', tone)}>
        <Icon aria-hidden className="size-3.5" />
        {t(source)}
      </span>
    );
  }
  return (
    <Tooltip content={t(source)}>
      <span
        role="img"
        tabIndex={0}
        aria-label={t(source)}
        // A 24×24 target (WCAG 2.5.8) around the 14 px icon, without growing the line.
        className={cn(
          'focus-ring -m-[5px] inline-flex size-6 items-center justify-center rounded-full',
          tone,
        )}
      >
        <Icon aria-hidden className="size-3.5" />
      </span>
    </Tooltip>
  );
}
