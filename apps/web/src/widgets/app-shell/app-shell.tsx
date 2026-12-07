'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { IconButton } from '@/shared/ui/icon-button';
import { Logo } from '@/shared/ui/logo';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import { Sidebar } from './sidebar';
import type { ShellUser } from './user-menu';

// Radix skips links when it picks the first focusable element, which would land on the user menu.
function focusCurrentNavItem(event: Event) {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  const link =
    event.currentTarget.querySelector<HTMLElement>('nav a[aria-current="page"]') ??
    event.currentTarget.querySelector<HTMLElement>('nav a');
  if (!link) return;
  event.preventDefault();
  link.focus();
}

export function AppShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      <a
        href="#main"
        className="focus-ring sr-only z-50 rounded-control bg-surface-raised px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t('skipToContent')}
      </a>
      <aside className="sticky top-0 hidden h-dvh border-r border-border-subtle lg:block">
        <Sidebar user={user} />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border-subtle bg-sidebar/95 px-4 backdrop-blur lg:hidden">
          <Link href="/" className="focus-ring rounded-control">
            <Logo name={tCommon('appName')} />
          </Link>
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger asChild>
              <IconButton label={t('open')} tooltip={false}>
                <Menu aria-hidden />
              </IconButton>
            </SheetTrigger>
            <SheetContent
              side="left"
              aria-describedby={undefined}
              className="bg-sidebar"
              onOpenAutoFocus={focusCurrentNavItem}
            >
              <SheetTitle className="sr-only">{t('label')}</SheetTitle>
              <Sidebar user={user} onNavigate={closeDrawer} />
            </SheetContent>
          </Sheet>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="flex-1 px-4 py-5 focus:outline-none sm:px-6 lg:px-9 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
