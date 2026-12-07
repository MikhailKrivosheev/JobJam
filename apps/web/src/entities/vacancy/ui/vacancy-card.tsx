'use client';

import type { VacancyListItem } from '@jobjam/shared';
import { MapPin } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import type { MouseEvent, ReactNode, Ref } from 'react';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { Badge } from '@/shared/ui/badge';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { Skeleton } from '@/shared/ui/skeleton';
import { applicationBadgeStatus } from '../model/application-badge';
import { MatchScore } from './match-score';
import { useSalaryText } from './salary-text';
import { OriginalLink } from './source-label';

const MAX_SKILLS = 4;

export function useVacancyPlace(): (
  vacancy: Pick<VacancyListItem, 'location' | 'workFormat'>,
) => string | null {
  const t = useTranslations('vacancy.workFormat');
  return (vacancy) => vacancy.location ?? (vacancy.workFormat === 'remote' ? t('remote') : null);
}

export function SkillChips({
  skills,
  max = MAX_SKILLS,
}: {
  skills: readonly string[];
  max?: number;
}) {
  const t = useTranslations('vacancy');
  const unique = [...new Set(skills)];
  // Show "+N" instead of the last chip only when it hides at least two skills.
  const visible = unique.length > max ? unique.slice(0, max - 1) : unique;
  const hidden = unique.slice(visible.length);
  return (
    <ul className="flex flex-wrap gap-2">
      {visible.map((skill) => (
        <li key={skill}>
          <Badge variant="tag" className="h-7 rounded-control px-2.5">
            {skill}
          </Badge>
        </li>
      ))}
      {hidden.length > 0 && (
        <li>
          <Badge
            variant="tag"
            className="h-7 rounded-control px-2.5 text-muted"
            title={hidden.join(', ')}
            aria-label={t('moreSkills', { count: hidden.length, skills: hidden.join(', ') })}
          >
            +{hidden.length}
          </Badge>
        </li>
      )}
    </ul>
  );
}

/** Plain left clicks open in place; modified clicks keep the browser's new-tab behaviour. */
export function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function VacancyCard({
  vacancy,
  href,
  onOpen,
  linkRef,
  actions,
}: {
  vacancy: VacancyListItem;
  href: string;
  onOpen?: () => void;
  /** The title link is the card's focus target, e.g. after a neighbour leaves the list. */
  linkRef?: Ref<HTMLAnchorElement>;
  actions?: ReactNode;
}) {
  const t = useTranslations('vacancy');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const salaryText = useSalaryText();
  const place = useVacancyPlace()(vacancy);
  const salary = salaryText(vacancy.salary);
  const [primarySource] = vacancy.sources;
  const badgeStatus = applicationBadgeStatus(vacancy.applicationStatus);

  return (
    <article className="relative flex min-w-0 flex-col rounded-card border border-border-subtle bg-surface px-5 pt-5 pb-4 transition-colors hover:border-border">
      <header className="flex items-start gap-3.5">
        <CompanyLogo name={vacancy.company.name} src={vacancy.company.logoUrl} size="lg" />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate text-xs font-medium tracking-wide text-muted uppercase">
            {vacancy.company.name}
          </p>
          <h3 className="mt-1 line-clamp-2 text-md font-medium text-foreground">
            <Link
              ref={linkRef}
              href={href}
              scroll={false}
              prefetch={false}
              onClick={(event) => {
                if (!onOpen || !isPlainClick(event)) return;
                event.preventDefault();
                onOpen();
              }}
              className="outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
            >
              {vacancy.title}
            </Link>
          </h3>
        </div>
        {primarySource && (
          <OriginalLink
            source={primarySource}
            vacancyTitle={vacancy.title}
            className="relative z-10"
          />
        )}
      </header>

      <div className="mt-4 flex flex-col gap-3 border-t border-border-subtle pt-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-base text-muted">{t('matchScore')}</span>
          <MatchScore match={vacancy.match} hiddenLabel={false} />
        </div>
        <div className="flex min-h-5 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
          <span className={salary ? 'text-foreground/90' : 'text-subtle'}>
            {salary ?? t('salary.notSpecified')}
          </span>
          {place && (
            <span className="ml-auto inline-flex min-w-0 items-center gap-1 text-muted">
              <MapPin aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">{place}</span>
            </span>
          )}
        </div>
      </div>

      {vacancy.skills.length > 0 && (
        <div className="mt-4 border-t border-border-subtle pt-4">
          <SkillChips skills={vacancy.skills} />
        </div>
      )}

      <footer className="mt-auto flex items-center justify-between gap-2 pt-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-subtle">
          <time dateTime={vacancy.discoveredAt}>
            {relativeTimeShort(format, locale, vacancy.discoveredAt, now)}
          </time>
          {vacancy.userState.interesting && <Badge variant="primary">{t('interesting')}</Badge>}
          {badgeStatus && <Badge variant="info">{t(`applicationStatus.${badgeStatus}`)}</Badge>}
        </div>
        {actions && <div className="relative z-10 flex shrink-0 items-center gap-1">{actions}</div>}
      </footer>
    </article>
  );
}

export function VacancyCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-border-subtle bg-surface p-5">
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-11 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-7 w-14" />
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-7 w-16" />
      </div>
      <Skeleton className="h-4 w-16" />
    </div>
  );
}
