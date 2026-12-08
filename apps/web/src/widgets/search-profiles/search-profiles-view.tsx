'use client';

import type { SearchProfile } from '@jobjam/shared';
import { Plus, ScanSearch } from 'lucide-react';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { useSearchProfiles } from '@/entities/search-profile/api/queries';
import { SourceMark } from '@/entities/integration/ui/source-mark';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { DeleteProfileDialog } from '@/features/search-profile-actions/delete-profile-dialog';
import { ProfileMenu } from '@/features/search-profile-actions/profile-menu';
import { ProfileFormSheet } from '@/features/search-profile-editor/profile-form-sheet';
import { cn } from '@/shared/lib/cn';
import { nearestAvailable } from '@/shared/lib/leave-focus';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot } from '@/shared/ui/status-dot';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-sm text-subtle">{label}</dt>
      <dd className="min-w-0 text-base text-foreground/90">{children}</dd>
    </div>
  );
}

function Chips({ items, empty }: { items: readonly string[]; empty: string }) {
  if (items.length === 0) return <span className="text-subtle">{empty}</span>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {[...new Set(items)].map((item) => (
        <li key={item}>
          <Badge variant="tag" className="h-6 rounded-item px-2">
            {item}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

function useConditions(): (profile: SearchProfile) => string[] {
  const t = useTranslations('searchProfiles.card');
  const tVacancy = useTranslations('vacancy');
  const format = useFormatter();
  return (profile) => {
    const money = (value: number) =>
      format.number(value, {
        style: 'currency',
        currency: profile.currency ?? 'RUB',
        maximumFractionDigits: 0,
      });
    const { salaryMin: min, salaryMax: max } = profile;
    const salary =
      min !== null && max !== null
        ? t('salaryRange', { min: money(min), max: money(max) })
        : min !== null
          ? t('salaryFrom', { amount: money(min) })
          : max !== null
            ? t('salaryTo', { amount: money(max) })
            : null;
    return [
      salary,
      ...profile.workFormats.map((value) => tVacancy(`workFormat.${value}`)),
      ...profile.locations,
      ...profile.employmentTypes.map((value) => tVacancy(`employmentType.${value}`)),
      ...profile.seniority.map((value) => tVacancy(`seniority.${value}`)),
      profile.englishLevel ? t('englishUpTo', { level: profile.englishLevel }) : null,
    ].filter((value): value is string => value !== null);
  };
}

function ProfileCard({
  profile,
  headingRef,
  onEdit,
  onDelete,
}: {
  profile: SearchProfile;
  headingRef: (node: HTMLHeadingElement | null) => () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('searchProfiles');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const sourceName = useSourceName();
  const conditions = useConditions()(profile);
  const active = profile.status === 'active';

  return (
    <Card className="gap-4 p-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="focus-ring min-w-0 truncate rounded-mark text-lg font-semibold"
            >
              {profile.name}
            </h2>
            <Badge variant={active ? 'success' : 'neutral'}>
              <StatusDot tone={active ? 'success' : 'neutral'} />
              {t(`status.${profile.status}`)}
            </Badge>
          </div>
          <p className="text-sm text-muted">
            {[
              t(`frequency.${profile.frequency}`),
              profile.lastRunAt
                ? t('card.lastRun', {
                    time: relativeTimeShort(format, locale, profile.lastRunAt, now),
                  })
                : t('card.neverRun'),
              t('card.found', { count: profile.foundCount }),
            ].join(' · ')}
          </p>
        </div>
        <ProfileMenu profile={profile} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <dl className={cn('flex flex-col gap-3', !active && 'opacity-75')}>
        <Row label={t('card.titles')}>
          <Chips items={profile.titles} empty={t('card.any')} />
        </Row>
        <Row label={t('card.technologies')}>
          <Chips items={profile.technologies} empty={t('card.any')} />
        </Row>
        {profile.keywords.length > 0 && (
          <Row label={t('form.keywords')}>
            <Chips items={profile.keywords} empty={t('card.any')} />
          </Row>
        )}
        <Row label={t('card.conditions')}>
          {conditions.length > 0 ? (
            conditions.join(' · ')
          ) : (
            <span className="text-subtle">{t('card.any')}</span>
          )}
        </Row>
        <Row label={t('card.sources')}>
          {profile.sources.length > 0 ? (
            <ul className="flex flex-wrap gap-x-3 gap-y-1.5">
              {profile.sources.map((source) => (
                <li key={source} className="inline-flex items-center gap-1.5">
                  <SourceMark source={source} />
                  {sourceName(source)}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-subtle">{t('card.any')}</span>
          )}
        </Row>
      </dl>
      {profile.excludedKeywords.length > 0 && (
        <p className="border-t border-border-subtle pt-3 text-sm text-muted">
          {t('card.excluded', { words: profile.excludedKeywords.join(', ') })}
        </p>
      )}
    </Card>
  );
}

function ProfileCardSkeleton() {
  return (
    <Card aria-hidden className="gap-4 p-5">
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-3.5 w-2/3" />
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-5/6" />
      <Skeleton className="h-6 w-3/4" />
    </Card>
  );
}

export function SearchProfilesView() {
  const t = useTranslations('searchProfiles');
  const devState = useDevState();
  const query = useSearchProfiles();
  const state = resolveWidgetState(query, (data) => data.length === 0, devState);
  const [editor, setEditor] = useState<{
    key: number;
    profile: SearchProfile | null;
    open: boolean;
  }>({ key: 0, profile: null, open: false });
  const [deleting, setDeleting] = useState<SearchProfile | null>(null);
  const headings = useRef(new Map<string, HTMLHeadingElement>());
  const createButton = useRef<HTMLButtonElement>(null);
  const orderAtDelete = useRef<string[]>([]);
  const deletingId = useRef<string | null>(null);

  const openEditor = (profile: SearchProfile | null) => {
    setEditor((current) => ({ key: current.key + 1, profile, open: true }));
  };

  const create = (
    <Button
      ref={createButton}
      onClick={() => {
        openEditor(null);
      }}
    >
      <Plus aria-hidden />
      {t('create')}
    </Button>
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('title')} subtitle={t('subtitle')} actions={create} />

      {state.status === 'loading' && (
        <div className="grid gap-4 xl:grid-cols-2" aria-busy>
          <span className="sr-only">{t('loading')}</span>
          {Array.from({ length: 4 }, (_, index) => (
            <ProfileCardSkeleton key={index} />
          ))}
        </div>
      )}
      {state.status === 'error' && (
        <Card>
          <ErrorState
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isRefetching}
          />
        </Card>
      )}
      {state.status === 'empty' && (
        <Card>
          <EmptyState
            icon={ScanSearch}
            title={t('empty.title')}
            description={t('empty.description')}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  openEditor(null);
                }}
              >
                <Plus aria-hidden />
                {t('empty.action')}
              </Button>
            }
          />
        </Card>
      )}
      {state.status === 'ready' && (
        <ul className="grid gap-4 xl:grid-cols-2">
          {state.data.map((profile) => (
            <li key={profile.id} className="flex min-w-0 flex-col [&>section]:flex-1">
              <ProfileCard
                profile={profile}
                headingRef={(node) => {
                  if (node) headings.current.set(profile.id, node);
                  return () => {
                    headings.current.delete(profile.id);
                  };
                }}
                onEdit={() => {
                  openEditor(profile);
                }}
                onDelete={() => {
                  orderAtDelete.current = state.data.map((item) => item.id);
                  deletingId.current = profile.id;
                  setDeleting(profile);
                }}
              />
            </li>
          ))}
        </ul>
      )}

      <ProfileFormSheet
        key={editor.key}
        open={editor.open}
        profile={editor.profile}
        onOpenChange={(open) => {
          setEditor((current) => ({ ...current, open }));
        }}
        fallbackFocus={() =>
          (editor.profile ? headings.current.get(editor.profile.id) : undefined) ??
          createButton.current
        }
      />
      <DeleteProfileDialog
        profile={deleting}
        onClose={() => {
          setDeleting(null);
        }}
        returnFocusTo={() => {
          // The card is gone after a delete: focus its nearest neighbour, else the create button.
          const id = deletingId.current;
          const own = id ? headings.current.get(id) : undefined;
          if (own) return own;
          const next = id
            ? nearestAvailable(orderAtDelete.current, id, (other) => headings.current.has(other))
            : null;
          return (next ? headings.current.get(next) : undefined) ?? createButton.current;
        }}
      />
    </div>
  );
}
