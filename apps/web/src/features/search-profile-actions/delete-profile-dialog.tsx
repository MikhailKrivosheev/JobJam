'use client';

import type { SearchProfile } from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useDeleteSearchProfile } from '@/entities/search-profile/api/queries';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { ConfirmDialog } from '@/shared/ui/alert-dialog';
import { toast } from '@/shared/ui/toaster';

export function DeleteProfileDialog({
  profile,
  onClose,
  returnFocusTo,
}: {
  profile: SearchProfile | null;
  onClose: () => void;
  returnFocusTo: () => HTMLElement | null;
}) {
  const t = useTranslations('searchProfiles');
  const { apiError } = useErrorText();
  const remove = useDeleteSearchProfile();
  // Keep the name on screen while the dialog fades out.
  const [shown, setShown] = useState(profile);
  if (profile !== null && profile !== shown) setShown(profile);
  const name = shown?.name ?? '';

  return (
    <ConfirmDialog
      open={profile !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t('confirmDelete.title', { name })}
      description={t('confirmDelete.description')}
      confirmLabel={t('confirmDelete.confirm')}
      destructive
      loading={remove.isPending}
      returnFocusTo={returnFocusTo}
      onConfirm={() => {
        if (!profile) return;
        remove.mutate(profile.id, {
          onSuccess: () => {
            toast.success(t('actions.deleted', { name }));
            onClose();
          },
          onError: (error) => {
            toast.error(apiError(error));
            onClose();
          },
        });
      }}
    />
  );
}
