import { redirect } from 'next/navigation';
import { getFormatter, getTranslations } from 'next-intl/server';
import { getCurrentUser } from '@/shared/api/server';

export default async function HomePage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const t = await getTranslations('home');
  const tLocale = await getTranslations('locale');
  const format = await getFormatter();

  const rows = [
    { label: t('email'), value: user.email },
    { label: t('language'), value: tLocale(user.locale) },
    { label: t('timezone'), value: user.timezone },
    {
      label: t('memberSince'),
      value: format.dateTime(new Date(user.createdAt), { dateStyle: 'long' }),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('title', { name: user.name ?? user.email })}</h1>
        <p className="mt-1 text-sm text-muted">{t('subtitle')}</p>
      </div>
      <section className="rounded-card border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-medium text-muted">{t('account')}</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted">{row.label}</dt>
              <dd className="text-sm">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
