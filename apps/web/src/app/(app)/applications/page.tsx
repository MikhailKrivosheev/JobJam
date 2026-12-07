import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { SectionPlaceholder } from '@/widgets/section-placeholder';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.applications');
  return { title: t('title') };
}

export default async function ApplicationsPage() {
  await requireUser();
  const t = await getTranslations('pages.applications');
  return <SectionPlaceholder title={t('title')} subtitle={t('subtitle')} />;
}
