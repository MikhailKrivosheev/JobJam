'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { authResponseSchema, type LoginRequest, loginRequestSchema } from '@jobjam/shared';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { apiRequest } from '@/shared/api/client';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { applyFieldErrors } from './apply-field-errors';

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
        autoComplete="current-password"
        error={fieldError(errors.password?.message)}
        {...form.register('password')}
      />
      <Button type="submit" loading={busy}>
        {t('login.submit')}
      </Button>
      <p className="text-center text-sm text-muted">
        {t('login.noAccount')}{' '}
        <Link href="/register" className="font-medium text-primary hover:underline">
          {t('login.toRegister')}
        </Link>
      </p>
    </form>
  );
}
