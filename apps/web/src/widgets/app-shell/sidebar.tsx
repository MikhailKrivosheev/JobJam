'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Logo } from '@/shared/ui/logo';
import { isNavItemActive, NAV_ITEMS } from './nav-items';
import { type ShellUser, UserMenu } from './user-menu';

export function Sidebar({ user, onNavigate }: { user: ShellUser; onNavigate?: () => void }) {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-20 shrink-0 items-center px-6">
        <Link href="/" onClick={onNavigate} className="focus-ring rounded-control">
          <Logo name={tCommon('appName')} />
        </Link>
      </div>
      <nav aria-label={t('label')} className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ key, href, icon: Icon }) => {
            const active = isNavItemActive(pathname, href);
            return (
              <li key={key}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'focus-ring flex h-11 items-center gap-3 rounded-control px-3 text-base transition-colors',
                    active
                      ? 'bg-surface-raised font-medium text-foreground'
                      : 'text-muted hover:bg-surface-hover/60 hover:text-foreground',
                  )}
                >
                  <Icon
                    aria-hidden
                    className={cn('size-4 shrink-0', active && 'text-foreground')}
                  />
                  <span className="truncate">{t(key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="shrink-0 border-t border-border-subtle p-3">
        <UserMenu user={user} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
