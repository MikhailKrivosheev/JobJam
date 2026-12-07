'use client';

import {
  APPLICATION_STATUSES,
  type ApplicationListItem,
  applicationStatusSchema,
} from '@jobjam/shared';
import { Ellipsis, PanelRightOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import {
  useChangeApplicationStatus,
  useRevertApplicationStatus,
} from '@/entities/application/api/queries';
import { STATUS_TONE } from '@/entities/application/model/status';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { IconButton } from '@/shared/ui/icon-button';
import { StatusDot } from '@/shared/ui/status-dot';
import { toast } from '@/shared/ui/toaster';

/** "Move to…" for a card or a row; drag and drop comes in Phase 5. */
export function ApplicationStatusMenu({
  application,
  onOpenDetails,
  onMoved,
}: {
  application: Pick<ApplicationListItem, 'id' | 'status' | 'vacancy'>;
  onOpenDetails: () => void;
  /** The card moves to another column and remounts: the caller puts focus back on it. */
  onMoved?: () => void;
}) {
  const t = useTranslations('applications.board');
  const tStatus = useTranslations('application.status');
  const change = useChangeApplicationStatus(application.id);
  const revert = useRevertApplicationStatus(application.id);
  const moved = useRef(false);
  const title = application.vacancy.title;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size="sm" tooltip={false} label={t('actions', { title })} className="size-7">
          <Ellipsis aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          // Only a board card remounts elsewhere; a table row stays, so its trigger gets focus back.
          if (moved.current && onMoved) event.preventDefault();
          moved.current = false;
        }}
      >
        <DropdownMenuItem onSelect={onOpenDetails}>
          <PanelRightOpen aria-hidden />
          {t('openDetails')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('moveTo')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={application.status}
          onValueChange={(value) => {
            const status = applicationStatusSchema.safeParse(value);
            if (!status.success || status.data === application.status) return;
            const previous = application.status;
            moved.current = true;
            onMoved?.();
            // A failed move is already rolled back and reported; its undo then has nothing to do.
            const entryId = change
              .mutateAsync({ status: status.data })
              .then((details) => details.history.at(-1)?.id ?? null)
              .catch(() => null);
            // Undo reverts this very move (status, send date, sender, history), not a new move back.
            toast(t('moved', { title, status: tStatus(status.data) }), {
              action: {
                label: t('undo'),
                onClick: () => {
                  void entryId.then((id) => {
                    if (id) revert.mutate({ entryId: id, restores: previous });
                  });
                },
              },
            });
          }}
        >
          {APPLICATION_STATUSES.map((status) => (
            <DropdownMenuRadioItem key={status} value={status}>
              <StatusDot tone={STATUS_TONE[status]} />
              {tStatus(status)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
