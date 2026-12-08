'use client';

import {
  AUTOMATION_LOG_KINDS,
  type AutomationLogKind,
  automationLogKindSchema,
} from '@jobjam/shared';
import { Activity, ListFilter } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useAutomationLog } from '@/entities/automation/api/queries';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ActivityList, ActivityListSkeleton } from './activity-list';

const RECENT = 4;
const PAGE = 20;
const ALL = 'all';
const NO_KINDS: readonly AutomationLogKind[] = [];

function FullLog() {
  const t = useTranslations('autoApply.log');
  const tKind = useTranslations('automationLog.kind');
  const tCommon = useTranslations('common');
  const [kind, setKind] = useState<AutomationLogKind | null>(null);
  const query = useAutomationLog(kind ? [kind] : NO_KINDS, PAGE);
  const state = resolveWidgetState(query, (data) => (data.pages[0]?.items.length ?? 0) === 0);
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;

  return (
    <SheetBody className="flex flex-col gap-4">
      <Tabs
        value={kind ?? ALL}
        onValueChange={(value) => {
          setKind(automationLogKindSchema.safeParse(value).data ?? null);
        }}
      >
        <TabsList variant="segmented" aria-label={t('filter')} className="max-w-full">
          <TabsTrigger value={ALL}>{t('all')}</TabsTrigger>
          {AUTOMATION_LOG_KINDS.map((value) => (
            <TabsTrigger key={value} value={value}>
              {tKind(value)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {state.status === 'loading' && <ActivityListSkeleton rows={8} />}
      {state.status === 'error' && (
        <ErrorState
          onRetry={() => {
            void query.refetch();
          }}
          retrying={query.isRefetching}
        />
      )}
      {state.status === 'empty' && (
        <EmptyState icon={ListFilter} title={t('emptyTitle')} description={t('emptyDescription')} />
      )}
      {state.status === 'ready' && (
        <>
          <ActivityList items={items} showSource />
          <div className="flex flex-col items-center gap-3 pb-2">
            <p className="text-sm text-subtle" aria-live="polite">
              {t('shown', { shown: items.length, total })}
            </p>
            {query.isFetchNextPageError && !query.isFetchingNextPage && (
              <p role="alert" className="text-sm text-danger">
                {tCommon('errorTitle')}
              </p>
            )}
            {query.hasNextPage && (
              <Button
                variant="outline"
                loading={query.isFetchingNextPage}
                onClick={() => {
                  void query.fetchNextPage();
                }}
              >
                {query.isFetchNextPageError ? tCommon('retry') : t('loadMore')}
              </Button>
            )}
          </div>
        </>
      )}
    </SheetBody>
  );
}

export function ActivityCard() {
  const t = useTranslations('autoApply.activity');
  const tLog = useTranslations('autoApply.log');
  const devState = useDevState();
  const query = useAutomationLog(NO_KINDS, RECENT);
  const state = resolveWidgetState(
    query,
    (data) => (data.pages[0]?.items.length ?? 0) === 0,
    devState,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-2">
        {state.status === 'loading' && <ActivityListSkeleton />}
        {state.status === 'error' && (
          <ErrorState
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isRefetching}
          />
        )}
        {state.status === 'empty' && (
          <EmptyState
            icon={Activity}
            title={t('emptyTitle')}
            description={t('emptyDescription')}
            className="py-8"
          />
        )}
        {state.status === 'ready' && (
          <>
            <ActivityList items={state.data.pages[0]?.items ?? []} />
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" className="w-full">
                  {t('viewAll')}
                </Button>
              </SheetTrigger>
              <SheetContent className="sm:max-w-2xl">
                <SheetHeader>
                  <SheetTitle>{tLog('title')}</SheetTitle>
                  <SheetDescription>{tLog('description')}</SheetDescription>
                </SheetHeader>
                <FullLog />
              </SheetContent>
            </Sheet>
          </>
        )}
      </CardContent>
    </Card>
  );
}
