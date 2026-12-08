'use client';

import type { ApplicationListItem } from '@jobjam/shared';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import type { ReactNode, Ref } from 'react';
import { StatusSourceMarker } from '@/entities/application/ui/status-label';
import { scoreTone } from '@/entities/vacancy/model/score';
import { isPlainClick } from '@/entities/vacancy/ui/vacancy-card';
import { cn } from '@/shared/lib/cn';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { Skeleton } from '@/shared/ui/skeleton';

const SCORE_TEXT = { high: 'text-success', medium: 'text-warning', low: 'text-subtle' } as const;

/** The status-specific line of the mockup: "Applied 2h ago", or a label over a date. */
function useStatusLines(): (application: ApplicationListItem) => [string, string?] {
  const t = useTranslations('application.card');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium' });
  return (application) => {
    const time = relativeTimeShort(format, locale, application.statusChangedAt, now);
    switch (application.status) {
      case 'interview': {
        const due =
          application.nextAction?.type === 'interview' ? application.nextAction.dueAt : null;
        return [t('interview'), due ? date(due) : t('interviewTbd')];
      }
      case 'offer':
        return [t('offer'), date(application.statusChangedAt)];
      default:
        return [t(application.status, { time })];
    }
  };
}

export function BoardCard({
  application,
  href,
  onOpen,
  linkRef,
  actions,
}: {
  application: ApplicationListItem;
  href: string;
  onOpen: () => void;
  linkRef?: Ref<HTMLAnchorElement>;
  actions?: ReactNode;
}) {
  const t = useTranslations('application.card');
  const format = useFormatter();
  const [first, second] = useStatusLines()(application);
  const { vacancy, matchScore } = application;

  return (
    <article className="relative flex flex-col gap-3 rounded-control border border-border-subtle bg-surface-raised/40 p-3 transition-colors focus-within:border-border hover:border-border hover:bg-surface-hover/60">
      <div className="flex items-start gap-2.5">
        <CompanyLogo name={vacancy.company.name} src={vacancy.company.logoUrl} />
        <div className="min-w-0 flex-1">
          <h4 className="truncate text-base font-medium">
            <Link
              ref={linkRef}
              href={href}
              scroll={false}
              className="focus-ring rounded-mark after:absolute after:inset-0 after:rounded-control"
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                onOpen();
              }}
            >
              {vacancy.title}
            </Link>
          </h4>
          <p className="truncate text-sm text-muted">{vacancy.company.name}</p>
        </div>
        {actions && <div className="relative z-10 -mt-1 -mr-1 shrink-0">{actions}</div>}
      </div>
      {/* When the status line and the match do not fit side by side, the match drops below. */}
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 text-xs text-subtle">
        <div className="flex max-w-full min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span className="truncate">{first}</span>
            {application.statusSource === 'verified' && (
              <span className="relative z-10 inline-flex">
                <StatusSourceMarker source="verified" />
              </span>
            )}
          </span>
          {second && <span className="truncate text-foreground/85">{second}</span>}
        </div>
        {matchScore !== null && (
          <span className="ml-auto shrink-0 whitespace-nowrap">
            {t('match')}{' '}
            <span className={cn('font-medium tabular-nums', SCORE_TEXT[scoreTone(matchScore)])}>
              {format.number(matchScore / 100, { style: 'percent' })}
            </span>
          </span>
        )}
      </div>
    </article>
  );
}

export function BoardCardSkeleton() {
  return (
    <div
      aria-hidden
      className="flex flex-col gap-3 rounded-control border border-border-subtle bg-surface-raised/40 p-3"
    >
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-9 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-3 w-full" />
    </div>
  );
}
