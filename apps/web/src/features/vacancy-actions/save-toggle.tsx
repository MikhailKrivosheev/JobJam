'use client';

import { isApplicationInProgress, type VacancyListItem } from '@jobjam/shared';
import { Bookmark, BookmarkCheck, SquareKanban } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { DisabledFeature } from '@/shared/ui/disabled-feature';
import { IconButton } from '@/shared/ui/icon-button';
import { type LeaveOptions, useVacancyMarks } from './use-vacancy-marks';

type SaveTarget = Pick<VacancyListItem, 'id' | 'userState' | 'title' | 'applicationStatus'>;

/** Past "Saved" the application lives on the board: the button says why it can't be toggled. */
function useInProgressReason(vacancy: SaveTarget): string | null {
  const t = useTranslations('vacancy');
  const status = vacancy.applicationStatus;
  if (status === null || !isApplicationInProgress(status)) return null;
  return t('actions.inProgressReason', { status: t(`applicationStatus.${status}`) });
}

export function SaveToggle({
  vacancy,
  className,
  ...leave
}: {
  vacancy: SaveTarget;
  className?: string;
} & LeaveOptions) {
  const t = useTranslations('vacancy.actions');
  const marks = useVacancyMarks(vacancy, leave);
  const inProgress = useInProgressReason(vacancy);
  if (inProgress) {
    return (
      <DisabledFeature reason={inProgress}>
        {(props) => (
          <IconButton
            size="sm"
            tooltip={false}
            label={t('inProgressTitle', { title: vacancy.title })}
            className={className}
            {...props}
          >
            <SquareKanban aria-hidden />
          </IconButton>
        )}
      </DisabledFeature>
    );
  }
  const saved = vacancy.userState.saved;
  return (
    <IconButton
      size="sm"
      label={
        saved
          ? t('unsaveTitle', { title: vacancy.title })
          : t('saveTitle', { title: vacancy.title })
      }
      aria-pressed={saved}
      className={cn(saved && 'text-primary-text hover:text-primary-text', className)}
      onClick={() => {
        marks.toggleSaved();
      }}
    >
      {saved ? (
        <BookmarkCheck aria-hidden className="fill-primary-soft" />
      ) : (
        <Bookmark aria-hidden />
      )}
    </IconButton>
  );
}

export function SaveButton({ vacancy }: { vacancy: SaveTarget }) {
  const t = useTranslations('vacancy.actions');
  const marks = useVacancyMarks(vacancy);
  const inProgress = useInProgressReason(vacancy);
  if (inProgress) {
    return (
      <DisabledFeature reason={inProgress}>
        {(props) => (
          <Button variant="secondary" size="sm" {...props}>
            <SquareKanban aria-hidden />
            {t('inProgressLabel')}
          </Button>
        )}
      </DisabledFeature>
    );
  }
  const saved = vacancy.userState.saved;
  return (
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
      {saved ? t('savedLabel') : t('save')}
    </Button>
  );
}
