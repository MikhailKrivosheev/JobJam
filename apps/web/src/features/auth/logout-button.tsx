'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { apiRequest } from '@/shared/api/client';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Button } from '@/shared/ui/button';

export function LogoutButton() {
  const t = useTranslations('auth');
  const { apiError } = useErrorText();
  const router = useRouter();
  const logout = useMutation({
    mutationFn: () => apiRequest('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      router.replace('/login');
      router.refresh();
    },
  });

  return (
    <div className="flex items-center gap-3">
      {logout.isError && (
        <span role="alert" className="text-xs text-danger">
          {apiError(logout.error)}
        </span>
      )}
      <Button
        variant="ghost"
        loading={logout.isPending || logout.isSuccess}
        onClick={() => {
          logout.mutate();
        }}
      >
        {t('logout')}
      </Button>
    </div>
  );
}
