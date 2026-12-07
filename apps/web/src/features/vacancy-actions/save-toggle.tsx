'use client';

import type { VacancyListItem } from '@jobjam/shared';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { IconButton } from '@/shared/ui/icon-button';
import { type LeaveOptions, useVacancyMarks } from './use-vacancy-marks';

export function SaveToggle({
  vacancy,
  className,
  ...leave
}: {
  vacancy: Pick<VacancyListItem, 'id' | 'userState' | 'title'>;
  className?: string;
} & LeaveOptions) {
  const t = useTranslations('vacancy.actions');
  const marks = useVacancyMarks(vacancy, leave);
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
