import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { UiShowcase } from './ui-showcase';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('devUi');
  return { title: t('title'), robots: { index: false } };
}

export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <UiShowcase />;
}
