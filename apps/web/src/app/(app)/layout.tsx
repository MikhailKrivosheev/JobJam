import type { ReactNode } from 'react';
import { requireUser } from '@/shared/api/server';
import { AppShell } from '@/widgets/app-shell/app-shell';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppShell user={{ name: user.name, email: user.email }}>{children}</AppShell>;
}
