import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LogoutButton } from '@/features/auth/logout-button';
import { LocaleSwitcher } from '@/features/locale-switcher/locale-switcher';
import { getCurrentUser } from '@/shared/api/server';
import { Logo } from '@/shared/ui/logo';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const t = await getTranslations('common');

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-border bg-sidebar px-6 py-3">
        <Logo name={t('appName')} />
        <div className="flex items-center gap-4">
          <span className="hidden text-sm text-muted sm:inline">{user.email}</span>
          <LocaleSwitcher persistToProfile />
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
