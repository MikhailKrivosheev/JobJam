'use client';

import type { VacancyDetails, VacancyMatch } from '@jobjam/shared';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileQuestion,
  Send,
  Sparkles,
  TriangleAlert,
  WandSparkles,
} from 'lucide-react';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { useVacancy } from '@/entities/vacancy/api/queries';
import { applicationBadgeStatus } from '@/entities/vacancy/model/application-badge';
import { RECOMMENDATION_TONE, scoreTone } from '@/entities/vacancy/model/score';
import { useSalaryText } from '@/entities/vacancy/ui/salary-text';
import { safeSourceLink, useSourceName } from '@/entities/vacancy/ui/source-label';
import { SkillChips, useVacancyPlace } from '@/entities/vacancy/ui/vacancy-card';
import { useVacancyMarks } from '@/features/vacancy-actions/use-vacancy-marks';
import { ApiError } from '@/shared/api/api-error';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { resolveWidgetState } from '@/shared/lib/dev-state';
import { useDevState } from '@/shared/lib/use-dev-state';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { CompanyLogo } from '@/shared/ui/company-logo';
import { DisabledFeature } from '@/shared/ui/disabled-feature';
import { ErrorState } from '@/shared/ui/error-state';
import { Progress } from '@/shared/ui/progress';
import { ScoreRing } from '@/shared/ui/score-ring';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet';
import { Skeleton } from '@/shared/ui/skeleton';

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('flex flex-col gap-3', className)}>
      <h3 className="text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function BulletList({ items, icon }: { items: readonly string[]; icon?: ReactNode }) {
  return (
    <ul className="flex flex-col gap-2 text-base text-foreground/90">
      {/* Texts can repeat ("3+ years"), so the position is the key. */}
      {items.map((item, index) => (
        <li key={index} className="flex gap-2.5">
          {icon ?? <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-subtle" />}
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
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

const SUB_SCORES = [
  'skillsScore',
  'experienceScore',
  'salaryScore',
  'locationScore',
  'languageScore',
] as const satisfies readonly (keyof VacancyMatch)[];

function Analysis({ analysis }: { analysis: VacancyMatch }) {
  const t = useTranslations('vacancyDetails.analysis');
  const tVacancy = useTranslations('vacancy');
  const format = useFormatter();
  const percent = (score: number) => format.number(score / 100, { style: 'percent' });
  const tone = RECOMMENDATION_TONE[analysis.recommendation];
  return (
    <div className="flex flex-col gap-5 rounded-card border border-border-subtle bg-surface-raised/40 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <ScoreRing
          value={analysis.overallScore}
          text={percent(analysis.overallScore)}
          label={t('overallLabel', { score: percent(analysis.overallScore) })}
          tone={tone}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <Badge variant={tone}>{tVacancy(`recommendation.${analysis.recommendation}`)}</Badge>
          <p className="text-base text-foreground/90">{analysis.explanation}</p>
        </div>
      </div>

      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {SUB_SCORES.map((key) => (
          <li key={key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-muted">{t(key)}</span>
              <span className="font-medium tabular-nums">{percent(analysis[key])}</span>
            </div>
            <Progress
              value={analysis[key]}
              tone={scoreTone(analysis[key]) === 'high' ? 'success' : 'warning'}
              aria-label={t(key)}
            />
          </li>
        ))}
      </ul>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">{t('matched')}</h4>
          {analysis.matchedSkills.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {[...new Set(analysis.matchedSkills)].map((skill) => (
                <li key={skill}>
                  <Badge variant="success">
                    <Check aria-hidden />
                    {skill}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-subtle">{t('none')}</p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">{t('missing')}</h4>
          {analysis.missingSkills.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {[...new Set(analysis.missingSkills)].map((skill) => (
                <li key={skill}>
                  <Badge variant="neutral">{skill}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-subtle">{t('none')}</p>
          )}
        </div>
      </div>

      {analysis.strengths.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">{t('strengths')}</h4>
          <BulletList
            items={analysis.strengths}
            icon={<Check aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />}
          />
        </div>
      )}
      {analysis.concerns.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="text-sm font-medium text-muted">{t('concerns')}</h4>
          <BulletList
            items={analysis.concerns}
            icon={<TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />}
          />
        </div>
      )}
    </div>
  );
}

function DetailsContent({ vacancy }: { vacancy: VacancyDetails }) {
  const t = useTranslations('vacancyDetails');
  const tVacancy = useTranslations('vacancy');
  const tActions = useTranslations('vacancy.actions');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const salaryText = useSalaryText();
  const sourceName = useSourceName();
  const place = useVacancyPlace()(vacancy);
  const marks = useVacancyMarks(vacancy);
  const languageName = new Intl.DisplayNames([locale], { type: 'language' });
  const { saved, ignored, interesting } = vacancy.userState;
  const badgeStatus = applicationBadgeStatus(vacancy.applicationStatus);
  const sourceLinks = vacancy.sources.map((source) => ({ source, link: safeSourceLink(source) }));
  const primaryLink = sourceLinks.find((entry) => entry.link !== null)?.link;
  const notSpecified = <span className="text-subtle">{t('notSpecified')}</span>;
  const publishedAt = vacancy.sources
    .map((source) => source.publishedAt)
    .filter((value): value is string => value !== null)
    .sort()[0];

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
            {badgeStatus && (
              <Badge variant="info" className="mt-2">
                {tVacancy(`applicationStatus.${badgeStatus}`)}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={saved ? 'secondary' : 'outline'}
            size="sm"
            aria-pressed={saved}
            onClick={() => {
              marks.toggleSaved();
            }}
          >
            {saved ? (
              <BookmarkCheck aria-hidden className="text-primary-text" />
            ) : (
              <Bookmark aria-hidden />
            )}
            {saved ? tActions('savedLabel') : tActions('save')}
          </Button>
          <Button
            variant={interesting ? 'secondary' : 'outline'}
            size="sm"
            aria-pressed={interesting}
            onClick={() => {
              marks.toggleInteresting();
            }}
          >
            <Sparkles aria-hidden className={cn(interesting && 'text-primary-text')} />
            {tVacancy('interesting')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              marks.toggleIgnored();
            }}
          >
            {ignored ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
            {ignored ? tActions('unignore') : tActions('ignore')}
          </Button>
          {primaryLink && (
            <Button asChild variant="ghost" size="sm">
              <a href={primaryLink.href} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden />
                {tVacancy('openOn', { host: primaryLink.host })}
              </a>
            </Button>
          )}
        </div>
      </SheetHeader>

      <SheetBody className="flex flex-col gap-7 py-5">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          <Fact label={t('facts.salary')}>{salaryText(vacancy.salary) ?? notSpecified}</Fact>
          <Fact label={t('facts.format')}>
            {vacancy.workFormat ? tVacancy(`workFormat.${vacancy.workFormat}`) : notSpecified}
          </Fact>
          <Fact label={t('facts.employment')}>
            {vacancy.employmentType
              ? tVacancy(`employmentType.${vacancy.employmentType}`)
              : notSpecified}
          </Fact>
          <Fact label={t('facts.seniority')}>
            {vacancy.seniority ? tVacancy(`seniority.${vacancy.seniority}`) : notSpecified}
          </Fact>
          <Fact label={t('facts.location')}>{vacancy.location ?? notSpecified}</Fact>
          <Fact label={t('facts.published')}>
            {publishedAt ? (
              <time dateTime={publishedAt}>
                {format.dateTime(new Date(publishedAt), { dateStyle: 'medium' })}
              </time>
            ) : (
              notSpecified
            )}
          </Fact>
          <Fact label={t('facts.discovered')}>
            <time dateTime={vacancy.discoveredAt}>
              {relativeTimeShort(format, locale, vacancy.discoveredAt, now)}
            </time>
          </Fact>
        </dl>

        <Section title={t('sections.analysis')}>
          {vacancy.analysis ? (
            <Analysis analysis={vacancy.analysis} />
          ) : (
            <div className="flex items-start gap-3 rounded-card border border-border-subtle p-4">
              <WandSparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
              <div>
                <p className="text-base font-medium">{t('analysis.pending')}</p>
                <p className="text-sm text-muted">{t('analysis.pendingDescription')}</p>
              </div>
            </div>
          )}
        </Section>

        {vacancy.skills.length > 0 && (
          <Section title={t('sections.skills')}>
            <SkillChips skills={vacancy.skills} max={vacancy.skills.length} />
          </Section>
        )}

        <Section title={t('sections.description')}>
          {/* Untrusted text from the source: rendered as text, line breaks kept. */}
          <p className="text-base whitespace-pre-line text-foreground/90">{vacancy.description}</p>
        </Section>
        {vacancy.requirements.length > 0 && (
          <Section title={t('sections.requirements')}>
            <BulletList items={vacancy.requirements} />
          </Section>
        )}
        {vacancy.responsibilities.length > 0 && (
          <Section title={t('sections.responsibilities')}>
            <BulletList items={vacancy.responsibilities} />
          </Section>
        )}
        {vacancy.conditions.length > 0 && (
          <Section title={t('sections.conditions')}>
            <BulletList items={vacancy.conditions} />
          </Section>
        )}
        {vacancy.languages.length > 0 && (
          <Section title={t('sections.languages')}>
            <ul className="flex flex-wrap gap-2">
              {vacancy.languages.map((language, index) => (
                <li key={`${String(index)}-${language.code}`}>
                  <Badge variant="tag" className="h-7 rounded-control px-2.5">
                    {languageName.of(language.code) ?? language.code}
                    {language.level && (
                      <span className="text-muted">
                        {language.level === 'native' ? t('nativeLevel') : language.level}
                      </span>
                    )}
                  </Badge>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title={t('sections.sources')}>
          <ul className="flex flex-col divide-y divide-border-subtle rounded-card border border-border-subtle">
            {sourceLinks.map(({ source, link }, index) => (
              <li
                key={`${String(index)}-${source.key}`}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-base font-medium">{sourceName(source.key)}</p>
                  {source.publishedAt && (
                    <p className="text-xs text-subtle">
                      {t('publishedAgo', {
                        time: relativeTimeShort(format, locale, source.publishedAt, now),
                      })}
                    </p>
                  )}
                </div>
                {link && (
                  <Button asChild variant="outline" size="sm">
                    <a href={link.href} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden />
                      {tVacancy('openOn', { host: link.host })}
                    </a>
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {vacancy.sources.length > 1 && (
            <p className="text-xs text-subtle">{t('merged', { count: vacancy.sources.length })}</p>
          )}
        </Section>

        {(vacancy.company.about ?? vacancy.company.size) && (
          <Section title={t('sections.company')}>
            {vacancy.company.about && (
              <p className="text-base text-foreground/90">{vacancy.company.about}</p>
            )}
            {vacancy.company.size && (
              <p className="text-sm text-muted">
                {t('companySize', { size: vacancy.company.size })}
              </p>
            )}
          </Section>
        )}
      </SheetBody>

      <SheetFooter>
        <DisabledFeature>
          {(props) => (
            <Button variant="outline" {...props}>
              <WandSparkles aria-hidden />
              {tActions('generateLetter')}
            </Button>
          )}
        </DisabledFeature>
        <DisabledFeature>
          {(props) => (
            <Button {...props}>
              <Send aria-hidden />
              {tActions('apply')}
            </Button>
          )}
        </DisabledFeature>
      </SheetFooter>
    </>
  );
}

function DetailsSkeleton() {
  const t = useTranslations('vacancyDetails');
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
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </SheetBody>
    </>
  );
}

export function VacancyDetailsSheet({
  id,
  onClose,
  returnFocusTo,
}: {
  id: string | null;
  onClose: () => void;
  /** Where focus goes when the opener is gone (the card was hidden from the panel). */
  returnFocusTo?: (id: string) => HTMLElement | null;
}) {
  const t = useTranslations('vacancyDetails');
  const devState = useDevState();
  // Keep the last vacancy rendered while the panel animates out.
  const [shownId, setShownId] = useState(id);
  if (id !== null && id !== shownId) setShownId(id);
  const query = useVacancy(shownId);
  const opener = useRef<HTMLElement | null>(null);
  const notFound = query.error instanceof ApiError && query.error.code === 'NOT_FOUND';
  // A single vacancy has no "empty" state; `?state=empty` applies to the lists only.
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
          // Still the card link here: Radix moves focus into the panel after this event.
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          // Without a Radix trigger focus would drop to <body>; the card may be gone after "ignore".
          event.preventDefault();
          const target = opener.current?.isConnected
            ? opener.current
            : ((shownId === null ? null : returnFocusTo?.(shownId)) ??
              document.getElementById('main'));
          target?.focus();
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
                onRetry={() => {
                  void query.refetch();
                }}
                retrying={query.isRefetching}
              />
            </>
          ))}
        {state.status === 'ready' && <DetailsContent vacancy={state.data} />}
      </SheetContent>
    </Sheet>
  );
}
