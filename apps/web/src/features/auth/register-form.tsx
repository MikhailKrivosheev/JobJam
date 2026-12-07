'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { authResponseSchema, type RegisterRequest, registerRequestSchema } from '@jobjam/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { apiRequest } from '@/shared/api/client';
import { applyFieldErrors } from '@/shared/lib/apply-field-errors';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';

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
      <FormField label={t('fields.name')} error={fieldError(errors.name?.message)}>
        {(control) => (
          <Input
            {...control}
            placeholder={t('fields.namePlaceholder')}
            autoComplete="name"
            {...form.register('name', {
              // An empty optional name means "not provided", not an invalid value.
              setValueAs: (value: string) => (value.trim() === '' ? undefined : value),
            })}
          />
        )}
      </FormField>
      <FormField label={t('fields.email')} error={fieldError(errors.email?.message)}>
        {(control) => (
          <Input {...control} type="email" autoComplete="email" {...form.register('email')} />
        )}
      </FormField>
      <FormField
        label={t('fields.password')}
        hint={t('fields.passwordHint')}
        error={fieldError(errors.password?.message)}
      >
        {(control) => (
          <Input
            {...control}
            type="password"
            autoComplete="new-password"
            {...form.register('password')}
          />
        )}
      </FormField>
      <Button type="submit" loading={busy} className="mt-1">
        {t('register.submit')}
      </Button>
      <p className="text-center text-base text-muted">
        {t('register.hasAccount')}{' '}
        <Link
          href="/login"
          className="focus-ring rounded-mark font-medium text-primary-text hover:underline"
        >
          {t('register.toLogin')}
        </Link>
      </p>
    </form>
  );
}
