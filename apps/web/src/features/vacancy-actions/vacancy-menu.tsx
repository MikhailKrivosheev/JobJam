'use client';

import type { VacancyListItem } from '@jobjam/shared';
import { Ellipsis, Eye, EyeOff, PanelRightOpen, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { IconButton } from '@/shared/ui/icon-button';
import { type LeaveOptions, useVacancyMarks } from './use-vacancy-marks';

export function VacancyMenu({
  vacancy,
  onOpenDetails,
  tab,
  onLeave,
  onStay,
}: {
  vacancy: Pick<VacancyListItem, 'id' | 'userState' | 'title'>;
  onOpenDetails: () => void;
} & LeaveOptions) {
  const t = useTranslations('vacancy.actions');
  const leaving = useRef(false);
  const marks = useVacancyMarks(vacancy, {
    tab,
    onLeave: () => {
      leaving.current = true;
      onLeave?.();
    },
    onStay,
  });
  const { interesting, ignored } = vacancy.userState;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size="sm" tooltip={false} label={t('more', { title: vacancy.title })}>
          <Ellipsis aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          // The trigger is leaving with its card; the list moves focus to a neighbour instead.
          if (leaving.current) event.preventDefault();
          leaving.current = false;
        }}
      >
        <DropdownMenuItem onSelect={onOpenDetails}>
          <PanelRightOpen aria-hidden />
          {t('openDetails')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            marks.toggleInteresting();
          }}
        >
          <Sparkles aria-hidden />
          {interesting ? t('unmarkInteresting') : t('markInteresting')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            marks.toggleIgnored();
          }}
        >
          {ignored ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
          {ignored ? t('unignore') : t('ignore')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
