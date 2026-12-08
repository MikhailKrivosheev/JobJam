'use client';

import {
  APPLICATION_STATUSES,
  type ApplicationListItem,
  type ApplicationStatus,
} from '@jobjam/shared';
import { ChevronLeft } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import {
  type ReactNode,
  type Ref,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { groupByStatus } from '@/entities/application/model/board';
import { STATUS_TONE } from '@/entities/application/model/status';
import { ApplicationStatusMenu } from '@/features/application-status/status-menu';
import { cn } from '@/shared/lib/cn';
import { StatusDot } from '@/shared/ui/status-dot';
import { Tooltip } from '@/shared/ui/tooltip';
import { BoardCard, BoardCardSkeleton } from './board-card';

// Column width of the mockup's board at 1440 px.
const COLUMN = 'w-[264px] shrink-0';

// The board opens on the part of the pipeline people come for (the mockup's first column).
const INITIAL_STATUS: ApplicationStatus = 'applied';

function BoardFrame({
  label,
  children,
  ref,
  onScroll,
}: {
  label: string;
  children: ReactNode;
  ref?: Ref<HTMLDivElement>;
  onScroll?: () => void;
}) {
  return (
    // Only the board scrolls sideways, never the page.
    <div
      ref={ref}
      role="region"
      aria-label={label}
      tabIndex={-1}
      onScroll={onScroll}
      className="-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-3 focus:outline-none sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
    >
      <div className="flex w-max items-start gap-3.5">{children}</div>
    </div>
  );
}

/** Columns scrolled fully out of view on the left. */
function countHiddenLeft(region: HTMLElement): number {
  // The visible area starts after the region's padding (the board bleeds to the edge on phones).
  const edge =
    region.getBoundingClientRect().left + parseFloat(getComputedStyle(region).paddingLeft) + 1;
  return [...region.querySelectorAll<HTMLElement>('[data-status]')].filter(
    (column) => column.getBoundingClientRect().right <= edge,
  ).length;
}

export function ApplicationsBoard({
  items,
  detailsHref,
  onOpen,
  dimmed,
}: {
  items: readonly ApplicationListItem[];
  detailsHref: (id: string) => string;
  onOpen: (id: string) => void;
  dimmed?: boolean;
}) {
  const t = useTranslations('applications.board');
  const tStatus = useTranslations('application.status');
  const format = useFormatter();
  const columns = useMemo(() => groupByStatus(items), [items]);
  const cardLinks = useRef(new Map<string, HTMLAnchorElement>());
  // A moved card remounts in its new column; focus follows it there.
  const pendingFocus = useRef<{ id: string; status: string } | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const [hiddenLeft, setHiddenLeft] = useState(0);

  // Once, on mount, and only if nothing has scrolled the board yet: a user's position wins.
  useLayoutEffect(() => {
    const element = region.current;
    if (!element || element.scrollLeft !== 0) return;
    const first = element.querySelector<HTMLElement>('[data-status]');
    const target = element.querySelector<HTMLElement>(`[data-status="${INITIAL_STATUS}"]`);
    if (first && target) {
      element.scrollLeft = target.getBoundingClientRect().left - first.getBoundingClientRect().left;
    }
    setHiddenLeft(countHiddenLeft(element));
  }, []);

  // A wider window brings hidden columns into view without a scroll event.
  useEffect(() => {
    const element = region.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setHiddenLeft(countHiddenLeft(element));
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  const showEarlier = () => {
    const element = region.current;
    if (!element) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollTo({ left: 0, behavior: reduced ? 'auto' : 'smooth' });
    // The button disappears once nothing is hidden, so focus moves into the first column.
    (element.querySelector<HTMLElement>('[data-status] a') ?? element).focus({
      preventScroll: true,
    });
  };

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    const moved = items.find((item) => item.id === pending.id);
    if (moved?.status === pending.status) return;
    pendingFocus.current = null;
    const link = cardLinks.current.get(pending.id);
    link?.focus();
    link?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [items]);

  return (
    <div className="relative">
      {hiddenLeft > 0 && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-background to-transparent max-lg:-left-4"
          />
          <Tooltip content={t('showEarlier', { count: hiddenLeft })}>
            <button
              type="button"
              onClick={showEarlier}
              aria-label={t('showEarlier', { count: hiddenLeft })}
              // In the page gutter (above the board on phones), so it never covers a column title.
              className="focus-ring absolute top-2.5 left-0 z-20 max-lg:-top-4 inline-flex h-7 items-center gap-0.5 rounded-full border border-border bg-surface-raised pr-2.5 pl-1.5 text-xs font-medium text-muted shadow-overlay tabular-nums hover:text-foreground lg:-left-8"
            >
              <ChevronLeft aria-hidden className="size-3.5" />
              {hiddenLeft}
            </button>
          </Tooltip>
        </>
      )}
      <BoardFrame
        label={t('label')}
        ref={region}
        onScroll={() => {
          if (region.current) setHiddenLeft(countHiddenLeft(region.current));
        }}
      >
        {columns.map((column) => (
          <section
            key={column.status}
            data-status={column.status}
            aria-labelledby={`column-${column.status}`}
            className={cn(
              COLUMN,
              'flex flex-col rounded-card border border-border-subtle bg-surface transition-opacity',
              dimmed && 'opacity-60',
            )}
          >
            <header className="flex h-12 items-center justify-between gap-2 border-b border-border-subtle px-4">
              <h3 id={`column-${column.status}`} className="flex min-w-0 items-center gap-2">
                <StatusDot tone={STATUS_TONE[column.status]} />
                <span className="truncate text-base font-medium">{tStatus(column.status)}</span>
              </h3>
              <span className="text-sm text-muted tabular-nums">
                {format.number(column.items.length)}
              </span>
            </header>
            {column.items.length > 0 ? (
              <ul className="flex flex-col gap-2.5 p-2.5">
                {column.items.map((application) => (
                  <li key={application.id}>
                    <BoardCard
                      application={application}
                      href={detailsHref(application.id)}
                      onOpen={() => {
                        onOpen(application.id);
                      }}
                      linkRef={(node) => {
                        if (node) cardLinks.current.set(application.id, node);
                        return () => {
                          cardLinks.current.delete(application.id);
                        };
                      }}
                      actions={
                        <ApplicationStatusMenu
                          application={application}
                          onOpenDetails={() => {
                            onOpen(application.id);
                          }}
                          onMoved={() => {
                            pendingFocus.current = {
                              id: application.id,
                              status: application.status,
                            };
                          }}
                        />
                      }
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-2.5 rounded-control border border-dashed border-border-subtle px-3 py-6 text-center text-sm text-subtle">
                {t('empty')}
              </p>
            )}
          </section>
        ))}
      </BoardFrame>
    </div>
  );
}

export function ApplicationsBoardSkeleton({ label }: { label: string }) {
  return (
    <BoardFrame label={label}>
      {APPLICATION_STATUSES.slice(0, 6).map((status, index) => (
        <div
          key={status}
          aria-hidden
          className={cn(
            COLUMN,
            'flex flex-col rounded-card border border-border-subtle bg-surface',
          )}
        >
          <div className="flex h-12 items-center border-b border-border-subtle px-4">
            <span className="h-3.5 w-24 animate-pulse rounded-control bg-surface-raised" />
          </div>
          <div className="flex flex-col gap-2.5 p-2.5">
            {Array.from({ length: 3 - (index % 2) }, (_, card) => (
              <BoardCardSkeleton key={card} />
            ))}
          </div>
        </div>
      ))}
    </BoardFrame>
  );
}
