'use client';

import type { ApplicationDetails, CoverLetterOrigin } from '@jobjam/shared';
import {
  ExternalLink,
  FileQuestion,
  type LucideIcon,
  PanelRightOpen,
  PenLine,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { useApplication } from '@/entities/application/api/queries';
import { STATUS_TONE } from '@/entities/application/model/status';
import { StatusSourceMarker } from '@/entities/application/ui/status-label';
import { scoreTone } from '@/entities/vacancy/model/score';
import { useSalaryText } from '@/entities/vacancy/ui/salary-text';
import { safeSourceLink, useSourceName } from '@/entities/vacancy/ui/source-label';
import { useVacancyPlace } from '@/entities/vacancy/ui/vacancy-card';
import { ApplicationNoteForm } from '@/features/application-notes/note-form';
import { ApplicationStatusSelect } from '@/features/application-status/status-select';
import { ApiError } from '@/shared/api/api-error';
import { cn } from '@/shared/lib/cn';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { useDevState } from '@/shared/lib/use-dev-state';
import { Badge, type BadgeVariant } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { ErrorState } from '@/shared/ui/error-state';
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@/shared/ui/sheet';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusDot } from '@/shared/ui/status-dot';

const SCORE_TEXT = { high: 'text-success', medium: 'text-warning', low: 'text-subtle' } as const;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className="text-base text-foreground">{children}</dd>
    </div>
  );
}

const ORIGIN_BADGE = {
  ai_generated: { icon: Sparkles, variant: 'primary' },
  ai_edited_by_user: { icon: Sparkles, variant: 'primary' },
  user_written: { icon: PenLine, variant: 'neutral' },
} as const satisfies Record<CoverLetterOrigin, { icon: LucideIcon; variant: BadgeVariant }>;

/** An AI letter is never passed off as the user's own text. */
function LetterOriginBadge({ origin }: { origin: CoverLetterOrigin }) {
  const t = useTranslations('applications.details.letterOrigin');
  const { icon: Icon, variant } = ORIGIN_BADGE[origin];
  return (
    <Badge variant={variant}>
      <Icon aria-hidden />
      {t(origin)}
    </Badge>
  );
}

function DetailsContent({ application }: { application: ApplicationDetails }) {
  const t = useTranslations('applications.details');
  const tNext = useTranslations('application.nextAction');
  const tStatus = useTranslations('application.status');
  const tSentBy = useTranslations('application.sentBy');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const salaryText = useSalaryText();
  const sourceName = useSourceName();
  const place = useVacancyPlace()(application.vacancy);
  const languageName = new Intl.DisplayNames([locale], { type: 'language' });
  const { vacancy } = application;
  const original = safeSourceLink(vacancy);
  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' });
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium' });
  const notSpecified = <span className="text-subtle">—</span>;
  const history = application.history.toReversed();

  return (
    <>
      <SheetHeader className="gap-4 pb-4">
        <div className="flex items-start gap-3.5">
          <CompanyLogo name={vacancy.company.name} src={vacancy.company.logoUrl} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium tracking-wide text-muted uppercase">
              {vacancy.company.name}
            </p>
            <SheetTitle className="mt-1 text-xl leading-7">{vacancy.title}</SheetTitle>
            <p className="mt-1 text-sm text-muted">
              {[place, salaryText(vacancy.salary)].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/vacancies?vacancy=${vacancy.id}`}>
              <PanelRightOpen aria-hidden />
              {t('openVacancy')}
            </Link>
          </Button>
          {original && (
            <Button asChild variant="ghost" size="sm">
              <a href={original.href} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                {t('openOn', { host: original.host })}
              </a>
            </Button>
          )}
        </div>
      </SheetHeader>

      <SheetBody className="flex flex-col gap-7 py-5">
        <Section title={t('status')}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <ApplicationStatusSelect application={application} />
            <StatusSourceMarker source={application.statusSource} showManual withText />
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 pt-1 sm:grid-cols-3">
            <Fact label={t('nextAction')}>
              {application.nextAction ? (
                <>
                  {tNext(application.nextAction.type)}
                  {application.nextAction.dueAt && (
                    <span className="block text-sm text-muted">
                      {dateTime(application.nextAction.dueAt)}
                    </span>
                  )}
                </>
              ) : (
                notSpecified
              )}
            </Fact>
            <Fact label={t('appliedAt')}>
              {application.appliedAt ? (
                <>
                  <time dateTime={application.appliedAt}>{date(application.appliedAt)}</time>
                  {application.mode && (
                    <span className="block text-sm text-muted">{tSentBy(application.mode)}</span>
                  )}
                </>
              ) : (
                <span className="text-subtle">{t('notApplied')}</span>
              )}
            </Fact>
            <Fact label={t('match')}>
              {application.matchScore === null ? (
                notSpecified
              ) : (
                <span className={cn('font-medium', SCORE_TEXT[scoreTone(application.matchScore)])}>
                  {format.number(application.matchScore / 100, { style: 'percent' })}
                </span>
              )}
            </Fact>
            <Fact label={t('salary')}>{salaryText(vacancy.salary) ?? notSpecified}</Fact>
            <Fact label={t('location')}>{place ?? notSpecified}</Fact>
            <Fact label={t('source')}>{sourceName(vacancy.source)}</Fact>
          </dl>
        </Section>

        <Section title={t('history')}>
          <ol className="flex flex-col">
            {history.map((entry, index) => (
              <li key={entry.id} className="relative flex gap-3 pb-4 last:pb-0">
                {index < history.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-4 bottom-0 left-[3px] w-px bg-border-subtle"
                  />
                )}
                <StatusDot tone={STATUS_TONE[entry.status]} className="mt-1.5" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-base font-medium">{tStatus(entry.status)}</span>
                    {entry.from === null && (
                      <span className="text-xs text-subtle">{t('historyFirst')}</span>
                    )}
                    <StatusSourceMarker source={entry.source} showManual withText />
                  </div>
                  <time dateTime={entry.at} className="text-xs text-subtle">
                    {dateTime(entry.at)}
                  </time>
                  {entry.note && <p className="text-sm text-foreground/90">{entry.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title={t('notes')}>
          <ApplicationNoteForm applicationId={application.id} />
          {application.notes.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {application.notes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-control border border-border-subtle bg-surface-raised/40 px-3.5 py-2.5"
                >
                  {/* User text: rendered as text, line breaks kept. */}
                  <p className="text-base whitespace-pre-line text-foreground/90">{note.text}</p>
                  <time dateTime={note.at} className="mt-1 block text-xs text-subtle">
                    {relativeTimeShort(format, locale, note.at, now)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-subtle">{t('noNotes')}</p>
          )}
        </Section>

        <Section title={t('coverLetter')}>
          {application.coverLetter ? (
            <div className="flex flex-col gap-2 rounded-card border border-border-subtle p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <LetterOriginBadge origin={application.coverLetter.origin} />
                <p className="text-xs text-subtle">
                  {t('coverLetterMeta', {
                    language: languageName.of(application.coverLetter.language) ?? '',
                    date: dateTime(application.coverLetter.createdAt),
                  })}
                </p>
              </div>
              <p className="text-xs text-subtle">{t('coverLetterSnapshot')}</p>
              <p className="text-base whitespace-pre-line text-foreground/90">
                {application.coverLetter.text}
              </p>
            </div>
          ) : (
            <p className="text-sm text-subtle">{t('noCoverLetter')}</p>
          )}
        </Section>
      </SheetBody>
    </>
  );
}

function DetailsSkeleton() {
  const t = useTranslations('applications.details');
  return (
    <>
      <SheetHeader>
        <SheetTitle className="sr-only">{t('loading')}</SheetTitle>
        <div className="flex items-center gap-3.5" aria-hidden>
          <Skeleton className="size-11 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-2/3" />
          </div>
        </div>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-9 w-60" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </SheetBody>
    </>
  );
}

export function ApplicationDetailsSheet({
  id,
  onClose,
}: {
  id: string | null;
  onClose: () => void;
}) {
  const t = useTranslations('applications.details');
  const devState = useDevState();
  // Keep the last application rendered while the panel animates out.
  const [shownId, setShownId] = useState(id);
  if (id !== null && id !== shownId) setShownId(id);
  const query = useApplication(shownId);
  const opener = useRef<HTMLElement | null>(null);
  const notFound = query.error instanceof ApiError && query.error.code === 'NOT_FOUND';
  const state = resolveWidgetState(query, () => false, devState === 'empty' ? null : devState);

  return (
    <Sheet
      open={id !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        className="sm:max-w-2xl"
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          // No Radix trigger: without this focus would drop to <body>.
          event.preventDefault();
          (opener.current?.isConnected ? opener.current : document.getElementById('main'))?.focus();
        }}
      >
        {state.status === 'loading' && <DetailsSkeleton />}
        {state.status === 'error' &&
          (notFound ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="inline-flex size-11 items-center justify-center rounded-card border border-border-subtle bg-surface-raised text-muted">
                <FileQuestion aria-hidden className="size-5" />
              </span>
              <SheetTitle className="text-lg font-medium">{t('notFoundTitle')}</SheetTitle>
              <p className="max-w-sm text-base text-muted">{t('notFoundDescription')}</p>
            </div>
          ) : (
            <>
              <SheetTitle className="sr-only">{t('errorTitle')}</SheetTitle>
              <ErrorState
                className="flex-1"
                title={t('errorTitle')}
                onRetry={() => {
                  void query.refetch();
                }}
                retrying={query.isRefetching}
              />
            </>
          ))}
        {state.status === 'ready' && <DetailsContent application={state.data} />}
      </SheetContent>
    </Sheet>
  );
}
