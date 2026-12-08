'use client';

import { type SourceKey, sourceKeySchema } from '@jobjam/shared';
import { Inbox, SearchX, SquareKanban, Table2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useApplications } from '@/entities/application/api/queries';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DebouncedSearch } from '@/shared/ui/debounced-search';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { ApplicationDetailsSheet } from './application-details-sheet';
import { ApplicationsBoard, ApplicationsBoardSkeleton } from './applications-board';
import { ApplicationsTable, ApplicationsTableSkeleton } from './applications-table';
import { applicationsViewSchema } from './url-state';
import { useApplicationsUrl } from './use-applications-url';

const FILTER_SOURCES: readonly SourceKey[] = [
  'hh',
  'habr',
  'telegram',
  'linkedin',
  'indeed',
  'greenhouse',
  'lever',
  'ashby',
  'rss',
];
const ALL_SOURCES = 'all';

export function ApplicationsView() {
  const t = useTranslations('applications');
  const sourceName = useSourceName();
  const devState = useDevState();
  const url = useApplicationsUrl();
  const { state, setState } = url;
  const query = useApplications({
    ...(state.q ? { q: state.q } : {}),
    sources: state.source ? [state.source] : [],
  });
  const widget = resolveWidgetState(query, (data) => data.items.length === 0, devState);
  const filtered = Boolean(state.q) || state.source !== null;

  const content = (() => {
    switch (widget.status) {
      case 'loading':
        return state.view === 'board' ? (
          <div aria-busy>
            <span className="sr-only">{t('loading')}</span>
            <ApplicationsBoardSkeleton label={t('board.label')} />
          </div>
        ) : (
          <Card aria-busy>
            <span className="sr-only">{t('loading')}</span>
            <ApplicationsTableSkeleton />
          </Card>
        );
      case 'error':
        return (
          <Card>
            <ErrorState
              onRetry={() => {
                void query.refetch();
              }}
              retrying={query.isRefetching}
            />
          </Card>
        );
      case 'empty':
        return (
          <Card>
            {filtered ? (
              <EmptyState
                icon={SearchX}
                title={t('filtered.title')}
                description={t('filtered.description')}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setState({ ...state, q: '', source: null });
                    }}
                  >
                    {t('filtered.reset')}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Inbox}
                title={t('empty.title')}
                description={t('empty.description')}
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/vacancies">{t('empty.action')}</Link>
                  </Button>
                }
              />
            )}
          </Card>
        );
      case 'ready':
        return state.view === 'board' ? (
          <ApplicationsBoard
            items={widget.data.items}
            detailsHref={url.detailsHref}
            onOpen={url.openDetails}
            dimmed={query.isPlaceholderData}
          />
        ) : (
          <Card>
            <ApplicationsTable
              items={widget.data.items}
              sort={state.sort}
              onSort={(sort) => {
                setState({ ...state, sort });
              }}
              detailsHref={url.detailsHref}
              onOpen={url.openDetails}
              dimmed={query.isPlaceholderData}
            />
          </Card>
        );
    }
  })();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('title')} />

      <Tabs
        value={state.view}
        onValueChange={(value) => {
          const view = applicationsViewSchema.safeParse(value);
          if (view.success) setState({ ...state, view: view.data });
        }}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList aria-label={t('view.label')} className="border-b-0">
            <TabsTrigger value="board" className="h-11 px-3.5">
              <SquareKanban aria-hidden />
              {t('view.board')}
            </TabsTrigger>
            <TabsTrigger value="table" className="h-11 px-3.5">
              <Table2 aria-hidden />
              {t('view.table')}
            </TabsTrigger>
          </TabsList>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <DebouncedSearch
              value={state.q}
              onSearch={(q) => {
                setState({ ...state, q }, 'replace');
              }}
              label={t('searchLabel')}
              placeholder={t('search')}
              className="sm:w-80"
            />
            <Select
              value={state.source ?? ALL_SOURCES}
              onValueChange={(value) => {
                setState({ ...state, source: sourceKeySchema.safeParse(value).data ?? null });
              }}
            >
              <SelectTrigger aria-label={t('source.label')} className="sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SOURCES}>{t('source.all')}</SelectItem>
                {FILTER_SOURCES.map((source) => (
                  <SelectItem key={source} value={source}>
                    {sourceName(source)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <TabsContent value={state.view} className="focus-visible:outline-offset-4">
          {content}
        </TabsContent>
      </Tabs>

      <ApplicationDetailsSheet id={url.openId} onClose={url.closeDetails} />
    </div>
  );
}
