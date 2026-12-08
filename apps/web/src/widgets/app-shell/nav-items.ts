import {
  Blocks,
  Briefcase,
  House,
  type LucideIcon,
  ScanSearch,
  Send,
  Settings,
  Zap,
} from 'lucide-react';

export type NavKey =
  | 'overview'
  | 'vacancies'
  | 'applications'
  | 'autoApply'
  | 'searchProfiles'
  | 'integrations'
  | 'settings';

export interface NavItem {
  key: NavKey;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'overview', href: '/', icon: House },
  { key: 'vacancies', href: '/vacancies', icon: Briefcase },
  { key: 'applications', href: '/applications', icon: Send },
  { key: 'autoApply', href: '/auto-apply', icon: Zap },
  { key: 'searchProfiles', href: '/search-profiles', icon: ScanSearch },
  { key: 'integrations', href: '/integrations', icon: Blocks },
  { key: 'settings', href: '/settings', icon: Settings },
];

/** `/` matches only itself; other items also match their nested routes (`/vacancies/123`). */
export function isNavItemActive(pathname: string, href: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (href === '/') return path === '/';
  return path === href || path.startsWith(`${href}/`);
}
