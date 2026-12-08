'use client';

import type { ApplicationListItem } from '@jobjam/shared';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import {
  type ApplicationSort,
  type ApplicationSortKey,
  sortApplications,
} from '@/entities/application/model/sort';
import { ApplicationStatusLabel, StatusSourceMarker } from '@/entities/application/ui/status-label';
import { scoreTone } from '@/entities/vacancy/model/score';
import { ScoreRings } from '@/entities/vacancy/ui/match-score';
import { useSalaryText } from '@/entities/vacancy/ui/salary-text';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { isPlainClick } from '@/entities/vacancy/ui/vacancy-card';
import { ApplicationStatusMenu } from '@/features/application-status/status-menu';
import { cn } from '@/shared/lib/cn';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { Skeleton } from '@/shared/ui/skeleton';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/table';

const SCORE_TEXT = { high: 'text-success', medium: 'text-warning', low: 'text-subtle' } as const;

type Column = { key: ApplicationSortKey | 'salary'; label: string; sortable: boolean };

function SortHeader({
  column,
  sort,
  onSort,
}: {
  column: Column;
  sort: ApplicationSort;
  onSort: (key: ApplicationSortKey) => void;
}) {
  const t = useTranslations('applications.table');
  const active = sort.key === column.key;
  const Icon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
  const { key } = column;
  if (!column.sortable || key === 'salary') return <TableHead>{column.label}</TableHead>;
  return (
    <TableHead
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className="px-1.5"
    >
      <button
        type="button"
        title={t('sortBy', { column: column.label })}
        className={cn(
          'focus-ring inline-flex h-7 items-center gap-1 rounded-item px-1.5 hover:text-foreground',
          active && 'text-foreground',
        )}
        onClick={() => {
          onSort(key);
        }}
      >
        {column.label}
        <Icon aria-hidden className={cn('size-3.5', !active && 'opacity-50')} />
      </button>
    </TableHead>
  );
}

export function ApplicationsTable({
  items,
  sort,
  onSort,
  detailsHref,
  onOpen,
  dimmed,
}: {
  items: readonly ApplicationListItem[];
  sort: ApplicationSort;
  onSort: (sort: ApplicationSort) => void;
  detailsHref: (id: string) => string;
  onOpen: (id: string) => void;
  dimmed?: boolean;
}) {
  const t = useTranslations('applications.table');
  const tNext = useTranslations('application.nextAction');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const salaryText = useSalaryText();
  const sourceName = useSourceName();
  const rows = useMemo(
    () => sortApplications(items, sort, locale, sourceName),
    [items, sort, locale, sourceName],
  );
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium' });

  const columns: Column[] = [
    { key: 'position', label: t('position'), sortable: true },
    { key: 'company', label: t('company'), sortable: true },
    { key: 'source', label: t('source'), sortable: true },
    { key: 'appliedAt', label: t('appliedAt'), sortable: true },
    { key: 'match', label: t('match'), sortable: true },
    { key: 'salary', label: t('salary'), sortable: false },
    { key: 'status', label: t('status'), sortable: true },
    { key: 'lastActivity', label: t('lastActivity'), sortable: true },
    { key: 'nextAction', label: t('nextAction'), sortable: true },
  ];

  const toggleSort = (key: ApplicationSortKey) => {
    // Numbers and dates start from the largest / newest, text from A.
    const firstDir = key === 'position' || key === 'company' || key === 'source' ? 'asc' : 'desc';
    onSort(
      sort.key === key ? { key, dir: sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: firstDir },
    );
  };

  const empty = <span className="text-subtle">—</span>;

  return (
    <Table className={cn('min-w-[1240px] transition-opacity', dimmed && 'opacity-60')}>
      <TableCaption className="sr-only">{t('caption')}</TableCaption>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columns.map((column) => (
            <SortHeader key={column.key} column={column} sort={sort} onSort={toggleSort} />
          ))}
          <TableHead>
            <span className="sr-only">{t('actions')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((application) => {
          const { vacancy } = application;
          return (
            <TableRow key={application.id}>
              <TableCell className="max-w-64">
                <Link
                  href={detailsHref(application.id)}
                  scroll={false}
                  className="focus-ring block truncate rounded-mark font-medium hover:text-primary-text"
                  onClick={(event) => {
                    if (!isPlainClick(event)) return;
                    event.preventDefault();
                    onOpen(application.id);
                  }}
                >
                  {vacancy.title}
                </Link>
              </TableCell>
              <TableCell className="max-w-48">
                <span className="flex items-center gap-2">
                  <CompanyLogo
                    name={vacancy.company.name}
                    src={vacancy.company.logoUrl}
                    size="sm"
                  />
                  <span className="truncate">{vacancy.company.name}</span>
                </span>
              </TableCell>
              <TableCell className="text-muted">{sourceName(vacancy.source)}</TableCell>
              <TableCell className="text-muted">
                {application.appliedAt ? (
                  <time dateTime={application.appliedAt}>{date(application.appliedAt)}</time>
                ) : (
                  empty
                )}
              </TableCell>
              <TableCell>
                {application.matchScore === null ? (
                  empty
                ) : (
                  // The match rings are the product's signature in every list.
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={cn(
                        'w-9 font-medium tabular-nums',
                        SCORE_TEXT[scoreTone(application.matchScore)],
                      )}
                    >
                      {format.number(application.matchScore / 100, { style: 'percent' })}
                    </span>
                    <ScoreRings score={application.matchScore} count={4} />
                  </span>
                )}
              </TableCell>
              <TableCell className="text-muted">{salaryText(vacancy.salary) ?? empty}</TableCell>
              <TableCell>
                <span className="inline-flex items-center gap-1.5">
                  <ApplicationStatusLabel status={application.status} />
                  <StatusSourceMarker source={application.statusSource} />
                </span>
              </TableCell>
              <TableCell className="text-muted">
                <time dateTime={application.lastActivityAt}>
                  {relativeTimeShort(format, locale, application.lastActivityAt, now)}
                </time>
              </TableCell>
              <TableCell>
                {application.nextAction ? (
                  <span className="flex flex-col">
                    <span>{tNext(application.nextAction.type)}</span>
                    {application.nextAction.dueAt && (
                      <time dateTime={application.nextAction.dueAt} className="text-xs text-subtle">
                        {date(application.nextAction.dueAt)}
                      </time>
                    )}
                  </span>
                ) : (
                  empty
                )}
              </TableCell>
              <TableCell className="w-10 px-2 text-right">
                <ApplicationStatusMenu
                  application={application}
                  onOpenDetails={() => {
                    onOpen(application.id);
                  }}
                />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

export function ApplicationsTableSkeleton() {
  return (
    <div aria-hidden className="flex flex-col divide-y divide-border-subtle">
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-3 py-3.5">
          <Skeleton className="h-3.5 w-1/4" />
          <Skeleton className="h-3.5 w-1/6" />
          <Skeleton className="h-3.5 w-1/12" />
          <Skeleton className="h-3.5 w-1/6" />
          <Skeleton className="h-3.5 flex-1" />
        </div>
      ))}
    </div>
  );
}
