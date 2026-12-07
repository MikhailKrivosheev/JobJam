'use client';

import {
  VACANCY_LIST_TABS,
  VACANCY_SORTS,
  vacancyListTabSchema,
  vacancySortSchema,
} from '@jobjam/shared';
import { Bookmark, BriefcaseBusiness, EyeOff, SearchX } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useVacancies } from '@/entities/vacancy/api/queries';
import {
  clearPanelFilters,
  countActiveFilters,
  type VacancyFilters,
} from '@/entities/vacancy/model/list-params';
import { VacancyCard, VacancyCardSkeleton } from '@/entities/vacancy/ui/vacancy-card';
import { SaveToggle } from '@/features/vacancy-actions/save-toggle';
import { VacancyMenu } from '@/features/vacancy-actions/vacancy-menu';
import { FiltersSheet } from '@/features/vacancy-filters/filters-sheet';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchInput } from '@/shared/ui/search-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useVacanciesUrl } from './use-vacancies-url';
import { VacancyDetailsSheet } from './vacancy-details-sheet';

const SEARCH_DEBOUNCE_MS = 300;
const EMPTY_ICONS = { all: BriefcaseBusiness, saved: Bookmark, ignored: EyeOff } as const;

function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const t = useTranslations('vacancies');
  const [text, setText] = useState(value);
  const lastSent = useRef(value);

  // Follow the URL when it changes from outside (Back, a reset), not while typing.
  useEffect(() => {
    if (value !== lastSent.current) {
      lastSent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text.trim() === lastSent.current) return;
    const timer = setTimeout(() => {
      lastSent.current = text.trim();
      onSearch(text.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [text, onSearch]);

  return (
    <SearchInput
      aria-label={t('searchLabel')}
      placeholder={t('search')}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
      }}
      className="sm:w-72"
    />
  );
}

export function VacanciesView() {
  const t = useTranslations('vacancies');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const devState = useDevState();
  const url = useVacanciesUrl();
  const { filters, setFilters } = url;
  const query = useVacancies(filters);
  const firstPage = query.data?.pages[0];
  const state = resolveWidgetState(
    query,
    (data) => (data.pages[0]?.items.length ?? 0) === 0,
    devState,
  );
  const filtered = Boolean(filters.q) || countActiveFilters(filters) > 0;
  const items = useMemo(
    () => (devState === null ? (query.data?.pages.flatMap((page) => page.items) ?? []) : []),
    [query.data, devState],
  );
  const shown = items.length;

  // A card that leaves the tab (hidden, unsaved, restored) takes the focused control with it.
  const cardLinks = useRef(new Map<string, HTMLAnchorElement>());
  const tabPanel = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<{ leaving: string; next: string | null } | null>(null);

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending || items.some((vacancy) => vacancy.id === pending.leaving)) return;
    pendingFocus.current = null;
    const link = pending.next ? cardLinks.current.get(pending.next) : undefined;
    (link ?? tabPanel.current)?.focus();
  }, [items]);

  const onLeave = (id: string) => {
    const index = items.findIndex((vacancy) => vacancy.id === id);
    const next = items[index + 1] ?? items[index - 1];
    pendingFocus.current = { leaving: id, next: next?.id ?? null };
  };

  const onSearch = (q: string) => {
    const next: VacancyFilters = { ...filters };
    delete next.q;
    setFilters(q ? { ...next, q } : next, 'replace');
  };

  const resetFilters = () => {
    const next = clearPanelFilters(filters);
    delete next.q;
    setFilters(next);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('title')} />

      <Tabs
        value={filters.tab}
        onValueChange={(value) => {
          const tab = vacancyListTabSchema.safeParse(value);
          if (tab.success) setFilters({ ...filters, tab: tab.data });
        }}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList aria-label={t('tabs.label')} className="border-b-0">
            {VACANCY_LIST_TABS.map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                // The short mobile label must not leak into the name the tab panel borrows.
                aria-label={[
                  t(`tabs.${tab}`),
                  firstPage && devState === null ? format.number(firstPage.counts[tab]) : null,
                ]
                  .filter(Boolean)
                  .join(' ')}
                className="h-11 px-3 sm:px-3.5"
              >
                {tab === 'all' ? (
                  <>
                    <span className="sm:hidden">{t('tabs.allShort')}</span>
                    <span className="hidden sm:inline">{t('tabs.all')}</span>
                  </>
                ) : (
                  t(`tabs.${tab}`)
                )}
                {firstPage && devState === null && (
                  <span className="text-xs font-normal text-subtle tabular-nums">
                    {format.number(firstPage.counts[tab])}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchBox value={filters.q ?? ''} onSearch={onSearch} />
            <div className="flex gap-2">
              <Select
                value={filters.sort}
                onValueChange={(value) => {
                  const sort = vacancySortSchema.safeParse(value);
                  if (sort.success) setFilters({ ...filters, sort: sort.data });
                }}
              >
                <SelectTrigger aria-label={t('sort.label')} className="min-w-0 flex-1 sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VACANCY_SORTS.map((sort) => (
                    <SelectItem key={sort} value={sort}>
                      {t(`sort.${sort}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FiltersSheet
                filters={filters}
                onApply={(next) => {
                  setFilters(next);
                }}
              />
            </div>
          </div>
        </div>

        <h2 className="sr-only">{t('results')}</h2>
        <TabsContent ref={tabPanel} value={filters.tab} className="focus-visible:outline-offset-4">
          {state.status === 'loading' && (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy>
              <span className="sr-only">{t('loading')}</span>
              {Array.from({ length: 6 }, (_, i) => (
                <VacancyCardSkeleton key={i} />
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
              {filtered ? (
                <EmptyState
                  icon={SearchX}
                  title={t('empty.filtered.title')}
                  description={t('empty.filtered.description')}
                  action={
                    <Button variant="outline" size="sm" onClick={resetFilters}>
                      {t('empty.filtered.reset')}
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={EMPTY_ICONS[filters.tab]}
                  title={t(`empty.${filters.tab}.title`)}
                  description={t(`empty.${filters.tab}.description`)}
                />
              )}
            </Card>
          )}

          {state.status === 'ready' && (
            <div className="flex flex-col gap-5">
              <ul
                aria-busy={query.isPlaceholderData}
                className={cn(
                  'grid gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3',
                  query.isPlaceholderData && 'opacity-60',
                )}
              >
                {state.data.pages.flatMap((page) =>
                  page.items.map((vacancy) => (
                    <li key={vacancy.id} className="flex min-w-0 flex-col [&>article]:flex-1">
                      <VacancyCard
                        vacancy={vacancy}
                        linkRef={(node) => {
                          if (node) cardLinks.current.set(vacancy.id, node);
                          return () => {
                            cardLinks.current.delete(vacancy.id);
                          };
                        }}
                        href={url.detailsHref(vacancy.id)}
                        onOpen={() => {
                          url.openDetails(vacancy.id);
                        }}
                        actions={
                          <>
                            <VacancyMenu
                              vacancy={vacancy}
                              tab={filters.tab}
                              onLeave={() => {
                                onLeave(vacancy.id);
                              }}
                              onOpenDetails={() => {
                                url.openDetails(vacancy.id);
                              }}
                            />
                            <SaveToggle
                              vacancy={vacancy}
                              tab={filters.tab}
                              onLeave={() => {
                                onLeave(vacancy.id);
                              }}
                            />
                          </>
                        }
                      />
                    </li>
                  )),
                )}
              </ul>
              <div className="flex flex-col items-center gap-3">
                <p className="text-sm text-subtle" aria-live="polite">
                  {t('shown', { shown, total: firstPage?.total ?? shown })}
                </p>
                {query.isFetchNextPageError && !query.isFetchingNextPage && (
                  <p role="alert" className="text-sm text-danger">
                    {t('loadMoreError')}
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
            </div>
          )}
        </TabsContent>
      </Tabs>

      <VacancyDetailsSheet id={url.openId} onClose={url.closeDetails} />
    </div>
  );
}
