'use client';

import { useMutation } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/api-error';
import { apiRequest } from '@/shared/api/client';
import { useAfterSignOut } from '@/shared/api/use-after-sign-out';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';

export function useLogout() {
  const afterSignOut = useAfterSignOut();
  const { apiError } = useErrorText();
  return useMutation({
    mutationFn: () => apiRequest('/auth/logout', { method: 'POST' }),
    onSuccess: afterSignOut,
    onError: (error) => {
      // An expired session is already handled by SignedOutRedirect; no error toast for it.
      if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') return;
      toast.error(apiError(error));
    },
  });
}
