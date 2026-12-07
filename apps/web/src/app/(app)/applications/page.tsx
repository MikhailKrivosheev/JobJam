import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { ApplicationsView } from '@/widgets/applications/applications-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('applications');
  return { title: t('title') };
}

export default async function ApplicationsPage() {
  await requireUser();
  return <ApplicationsView />;
}
