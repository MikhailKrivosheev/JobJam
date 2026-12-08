'use client';

import { BriefcaseBusiness, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useRecentVacancies } from '@/entities/vacancy/api/queries';
import { MatchScore } from '@/entities/vacancy/ui/match-score';
import { useSalaryText } from '@/entities/vacancy/ui/salary-text';
import { useVacancyPlace } from '@/entities/vacancy/ui/vacancy-card';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Button } from '@/shared/ui/button';
import { Card, CardAction, CardHeader, CardTitle } from '@/shared/ui/card';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';

const LIMIT = 5;
const ROW_GRID =
  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,11rem)_10rem_9rem_4.5rem]';

export function RecentVacanciesCard() {
  const t = useTranslations('overview.recent');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const devState = useDevState();
  const salaryText = useSalaryText();
  const placeOf = useVacancyPlace();
  const query = useRecentVacancies(LIMIT);
  const state = resolveWidgetState(query, (page) => page.items.length === 0, devState);

  return (
    <Card>
      <CardHeader className="items-center pb-2">
        <CardTitle>{t('title')}</CardTitle>
        <CardAction>
          <Button asChild variant="secondary" size="sm">
            <Link href="/vacancies">{t('viewAll')}</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <div className="px-5 pb-3">
        {state.status === 'loading' && (
          <ul aria-hidden className="flex flex-col">
            {Array.from({ length: 3 }, (_, i) => (
              <li
                key={i}
                className="flex items-center gap-3 border-b border-border-subtle py-3 last:border-0"
              >
                <Skeleton className="size-9 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-1/5" />
                </div>
                <Skeleton className="hidden h-4 w-40 lg:block" />
              </li>
            ))}
          </ul>
        )}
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
            icon={BriefcaseBusiness}
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            className="py-8"
          />
        )}
        {state.status === 'ready' && (
          <ul className="flex flex-col">
            {state.data.items.map((vacancy) => {
              const place = placeOf(vacancy);
              const salary = salaryText(vacancy.salary);
              return (
                <li key={vacancy.id} className="border-b border-border-subtle last:border-0">
                  <Link
                    href={`/vacancies?vacancy=${encodeURIComponent(vacancy.id)}`}
                    className={`focus-ring -mx-2 rounded-control px-2 py-3.5 transition-colors hover:bg-surface-hover/50 ${ROW_GRID}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CompanyLogo
                        name={vacancy.company.name}
                        src={vacancy.company.logoUrl}
                        size="lg"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-md font-medium text-foreground">
                          {vacancy.title}
                        </span>
                        <span className="truncate text-sm text-muted">{vacancy.company.name}</span>
                      </span>
                    </span>
                    <span className="hidden min-w-0 items-center gap-1.5 text-sm text-muted lg:flex">
                      {place && (
                        <>
                          <MapPin aria-hidden className="size-3.5 shrink-0" />
                          <span className="truncate">{place}</span>
                        </>
                      )}
                    </span>
                    <span className="hidden truncate text-right text-sm text-foreground/90 tabular-nums lg:block">
                      {salary ?? <span className="text-subtle">—</span>}
                    </span>
                    <MatchScore match={vacancy.match} rings={4} className="justify-self-end" />
                    <time
                      dateTime={vacancy.discoveredAt}
                      className="col-start-2 justify-self-end text-sm text-subtle lg:col-start-auto"
                    >
                      {relativeTimeShort(format, locale, vacancy.discoveredAt, now)}
                    </time>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
