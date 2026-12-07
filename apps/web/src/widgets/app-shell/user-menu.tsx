'use client';

import { LOCALES } from '@jobjam/shared';
import { ChevronsUpDown, Languages, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useLogout } from '@/features/auth/use-logout';
import { useLocaleSwitch } from '@/shared/i18n/use-locale-switch';
import { parseLocale } from '@/shared/config/locale';
import { Avatar } from '@/shared/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

export interface ShellUser {
  name: string | null;
  email: string;
}

export function UserMenu({ user, onNavigate }: { user: ShellUser; onNavigate?: () => void }) {
  const t = useTranslations('userMenu');
  const tLocale = useTranslations('locale');
  const { locale, switchLocale, pending } = useLocaleSwitch({ persistToProfile: true });
  const logout = useLogout();
  const displayName = user.name ?? user.email;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="focus-ring flex w-full items-center gap-3 rounded-control p-2 text-left transition-colors hover:bg-surface-hover data-[state=open]:bg-surface-hover">
        <Avatar name={user.name} email={user.email} size="lg" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium text-foreground">{displayName}</span>
          {user.name && <span className="truncate text-xs text-subtle">{user.email}</span>}
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-subtle" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
      >
        <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings" onClick={onNavigate}>
            <Settings aria-hidden />
            {t('settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={pending}>
            <Languages aria-hidden />
            {t('language')}
            <span className="ml-auto pl-3 text-xs text-subtle">{tLocale(locale)}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={locale}
              onValueChange={(value) => {
                const next = parseLocale(value);
                if (next) switchLocale(next);
              }}
            >
              {LOCALES.map((option) => (
                <DropdownMenuRadioItem key={option} value={option} lang={option}>
                  {tLocale(option)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={logout.isPending || logout.isSuccess}
          onSelect={() => {
            logout.mutate();
          }}
        >
          <LogOut aria-hidden />
          {t('logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
