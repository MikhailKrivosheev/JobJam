'use client';

import type { SearchProfile } from '@jobjam/shared';
import { Ellipsis, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useUpdateSearchProfile } from '@/entities/search-profile/api/queries';
import { useErrorText } from '@/shared/i18n/use-error-text';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { IconButton } from '@/shared/ui/icon-button';
import { toast } from '@/shared/ui/toaster';

/** Edit and delete open dialogs owned by the list, so they outlive the card they started from. */
export function ProfileMenu({
  profile,
  onEdit,
  onDelete,
}: {
  profile: SearchProfile;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('searchProfiles');
  const { apiError } = useErrorText();
  const update = useUpdateSearchProfile();
  const paused = profile.status === 'paused';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton size="sm" tooltip={false} label={t('card.actions', { name: profile.name })}>
          <Ellipsis aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil aria-hidden />
          {t('actions.edit')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            update.mutate(
              { id: profile.id, update: { status: paused ? 'active' : 'paused' } },
              {
                onSuccess: () => {
                  toast.success(
                    t(paused ? 'actions.resumed' : 'actions.paused', { name: profile.name }),
                  );
                },
                onError: (error) => {
                  toast.error(apiError(error));
                },
              },
            );
          }}
        >
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          {paused ? t('actions.resume') : t('actions.pause')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 aria-hidden />
          {t('actions.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
