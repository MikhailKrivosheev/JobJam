import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { SectionPlaceholder } from '@/widgets/section-placeholder';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pages.overview');
  return { title: t('title') };
}

export default async function OverviewPage() {
  const user = await requireUser();
  const t = await getTranslations('pages.overview');
  return (
    <SectionPlaceholder
      title={t('welcome', { name: user.name ?? user.email })}
      subtitle={t('subtitle')}
    />
  );
}
