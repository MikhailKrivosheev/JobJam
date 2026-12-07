import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { OverviewView } from '@/widgets/overview/overview-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('overview');
  return { title: t('title') };
}

export default async function OverviewPage() {
  const user = await requireUser();
  return <OverviewView name={user.name ?? user.email} />;
}
