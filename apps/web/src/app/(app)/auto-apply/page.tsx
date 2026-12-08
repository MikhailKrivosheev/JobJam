import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { AutoApplyView } from '@/widgets/auto-apply/auto-apply-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('autoApply');
  return { title: t('title') };
}

export default async function AutoApplyPage() {
  await requireUser();
  return <AutoApplyView />;
}
