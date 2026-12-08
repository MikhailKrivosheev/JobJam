import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RegisterForm } from '@/features/auth/register-form';
import { AuthHeading } from '@/widgets/auth-heading';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.register');
  return { title: t('title') };
}

export default async function RegisterPage() {
  const t = await getTranslations('auth.register');
  return (
    <>
      <AuthHeading title={t('title')} subtitle={t('subtitle')} />
      <RegisterForm />
    </>
  );
}
