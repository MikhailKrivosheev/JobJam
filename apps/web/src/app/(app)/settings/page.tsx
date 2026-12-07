import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { PageHeader } from '@/shared/ui/page-header';
import { SettingsTabs } from '@/widgets/settings/settings-tabs';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('settings');
  return { title: t('title') };
}

export default async function SettingsPage() {
  await requireUser();
  const t = await getTranslations('settings');
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <SettingsTabs />
    </div>
  );
}
