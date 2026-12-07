import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/features/locale-switcher/locale-switcher';
import { getCurrentUser } from '@/shared/api/server';
import { Logo } from '@/shared/ui/logo';

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await getCurrentUser()) redirect('/');
  const t = await getTranslations('common');

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-4 py-4 sm:px-6">
        <Logo name={t('appName')} />
        <LocaleSwitcher />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm rounded-card border border-border-subtle bg-surface p-6 shadow-overlay">
          {children}
        </div>
      </main>
    </div>
  );
}
