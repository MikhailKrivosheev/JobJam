'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { authResponseSchema, type LoginRequest, loginRequestSchema } from '@jobjam/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { apiRequest } from '@/shared/api/client';
import { applyFieldErrors } from '@/shared/lib/apply-field-errors';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';

const FIELDS = ['email', 'password'] as const;

export function LoginForm() {
  const t = useTranslations('auth');
  const { apiError, fieldError } = useErrorText();
  const router = useRouter();
  const form = useForm({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  });

  const login = useMutation({
    mutationFn: (data: LoginRequest) =>
      apiRequest('/auth/login', { method: 'POST', body: data, schema: authResponseSchema }),
    onSuccess: () => {
      router.replace('/');
      router.refresh();
    },
    onError: (error) => {
      applyFieldErrors(error, FIELDS, form.setError);
    },
  });

  const { errors } = form.formState;
  const busy = login.isPending || login.isSuccess;

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        void form.handleSubmit((data) => {
          login.mutate(data);
        })(event);
      }}
    >
      {login.isError && <Alert>{apiError(login.error)}</Alert>}
      <FormField label={t('fields.email')} error={fieldError(errors.email?.message)}>
        {(control) => (
          <Input {...control} type="email" autoComplete="email" {...form.register('email')} />
        )}
      </FormField>
      <FormField label={t('fields.password')} error={fieldError(errors.password?.message)}>
        {(control) => (
          <Input
            {...control}
            type="password"
            autoComplete="current-password"
            {...form.register('password')}
          />
        )}
      </FormField>
      <Button type="submit" loading={busy} className="mt-1">
        {t('login.submit')}
      </Button>
      <p className="text-center text-base text-muted">
        {t('login.noAccount')}{' '}
        <Link
          href="/register"
          className="focus-ring rounded-mark font-medium text-primary-text hover:underline"
        >
          {t('login.toRegister')}
        </Link>
      </p>
    </form>
  );
}
