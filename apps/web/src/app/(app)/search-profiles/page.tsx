import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { SearchProfilesView } from '@/widgets/search-profiles/search-profiles-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('searchProfiles');
  return { title: t('title') };
}

export default async function SearchProfilesPage() {
  await requireUser();
  return <SearchProfilesView />;
}
