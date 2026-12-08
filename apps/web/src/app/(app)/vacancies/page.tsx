import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/shared/api/server';
import { VacanciesView } from '@/widgets/vacancies/vacancies-view';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('vacancies');
  return { title: t('title') };
}

export default async function VacanciesPage() {
  await requireUser();
  return <VacanciesView />;
}
