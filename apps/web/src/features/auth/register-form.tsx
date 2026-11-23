'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { authResponseSchema, type RegisterRequest, registerRequestSchema } from '@jobjam/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { apiRequest } from '@/shared/api/client';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { applyFieldErrors } from './apply-field-errors';

const FIELDS = ['name', 'email', 'password'] as const;

export function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale();
  const { apiError, fieldError } = useErrorText();
  const router = useRouter();
  const form = useForm({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });

  const register = useMutation({
    mutationFn: (data: RegisterRequest) =>
      apiRequest('/auth/register', {
        method: 'POST',
        body: { ...data, locale },
        schema: authResponseSchema,
      }),
    onSuccess: () => {
      router.replace('/');
      router.refresh();
    },
    onError: (error) => {
      applyFieldErrors(error, FIELDS, form.setError);
    },
  });

  const { errors } = form.formState;
  const busy = register.isPending || register.isSuccess;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void form.handleSubmit((data) => {
          register.mutate(data);
        })(event);
      }}
    >
      {register.isError && <Alert>{apiError(register.error)}</Alert>}
      <TextField
        label={t('fields.name')}
        placeholder={t('fields.namePlaceholder')}
        autoComplete="name"
        error={fieldError(errors.name?.message)}
        {...form.register('name', {
          // An empty optional name means "not provided", not an invalid value.
          setValueAs: (value: string) => (value.trim() === '' ? undefined : value),
        })}
      />
      <TextField
        label={t('fields.email')}
        type="email"
        autoComplete="email"
        error={fieldError(errors.email?.message)}
        {...form.register('email')}
      />
      <TextField
        label={t('fields.password')}
        type="password"
        autoComplete="new-password"
        hint={t('fields.passwordHint')}
        error={fieldError(errors.password?.message)}
        {...form.register('password')}
      />
      <Button type="submit" loading={busy}>
        {t('register.submit')}
      </Button>
      <p className="text-center text-sm text-muted">
        {t('register.hasAccount')}{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">
          {t('register.toLogin')}
        </Link>
      </p>
    </form>
  );
}
