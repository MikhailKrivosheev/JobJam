import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from '@/features/auth/login-form';
import { AuthHeading } from '@/widgets/auth-heading';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.login');
  return { title: t('title') };
}

export default async function LoginPage() {
  const t = await getTranslations('auth.login');
  return (
    <>
      <AuthHeading title={t('title')} subtitle={t('subtitle')} />
      <LoginForm />
    </>
  );
}
