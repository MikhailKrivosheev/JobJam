import { Construction } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Card } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageHeader } from '@/shared/ui/page-header';

/** Temporary body of a section whose real page arrives later in Phase 2. */
export async function SectionPlaceholder({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  const t = await getTranslations('placeholder');
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <Card>
        <EmptyState icon={Construction} title={t('title')} description={t('description')} />
      </Card>
    </div>
  );
}
