import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { SectionPlaceholder } from '@/widgets/section-placeholder';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.integrations');
  return { title: t('title') };
}

export default async function IntegrationsPage() {
  await requireUser();
  const t = await getTranslations('pages.integrations');
  return <SectionPlaceholder title={t('title')} subtitle={t('subtitle')} />;
}
