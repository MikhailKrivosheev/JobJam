'use client';

import { type Locale, profileSchema } from '@jobjam/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useCallback, useTransition } from 'react';
import { apiRequest } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';
import { setLocaleCookie } from './locale-actions';

export function useLocaleSwitch({ persistToProfile }: { persistToProfile: boolean }) {
  const current = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { apiError } = useErrorText();
  const [pending, startTransition] = useTransition();

  const switchLocale = useCallback(
    (locale: Locale) => {
      if (locale === current) return;
      startTransition(async () => {
        try {
          // Profile first: a failed PATCH must not leave the cookie and the profile out of sync.
          if (persistToProfile) {
            const profile = await apiRequest('/me/profile', {
              method: 'PATCH',
              body: { locale },
              schema: profileSchema,
            });
            queryClient.setQueryData(queryKeys.profile, profile);
          }
          await setLocaleCookie(locale);
          router.refresh();
        } catch (error) {
          console.error('Locale switch failed', error);
          toast.error(apiError(error));
        }
      });
    },
    [apiError, current, persistToProfile, queryClient, router],
  );

  return { locale: current, switchLocale, pending };
}
