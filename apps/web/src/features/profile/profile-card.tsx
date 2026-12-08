'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type Profile,
  PROFILE_TEXT_LIMITS,
  profileSchema,
  type UpdateProfileRequest,
} from '@jobjam/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { apiRequest } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { applyFieldErrors } from '@/shared/lib/apply-field-errors';
import { Button } from '@/shared/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { ErrorState } from '@/shared/ui/error-state';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/toaster';
import {
  buildProfileUpdate,
  PROFILE_FORM_FIELDS,
  profileFormSchema,
  toProfileFormValues,
} from './profile-form-schema';
import { getTimezoneOptions } from './timezones';
import { useProfile } from './use-profile';

export function ProfileCard() {
  const t = useTranslations('settings.profile');
  const tCommon = useTranslations('common');
  const profile = useProfile();

  return (
    <Card aria-busy={profile.isPending || undefined}>
      <CardHeader>
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </div>
      </CardHeader>
      {profile.isPending ? (
        <ProfileFormSkeleton label={tCommon('loading')} />
      ) : profile.isError ? (
        <ErrorState
          onRetry={() => {
            void profile.refetch();
          }}
          retrying={profile.isFetching}
        />
      ) : (
        <ProfileForm profile={profile.data} />
      )}
    </Card>
  );
}

function ProfileFormSkeleton({ label }: { label: string }) {
  return (
    <CardContent className="grid gap-4 sm:grid-cols-2">
      <span className="sr-only">{label}</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9" />
        </div>
      ))}
    </CardContent>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const t = useTranslations('settings.profile');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const { apiError, fieldError } = useErrorText();
  const queryClient = useQueryClient();
  const router = useRouter();
  const timezones = useMemo(() => getTimezoneOptions(profile.timezone), [profile.timezone]);

  const form = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toProfileFormValues(profile),
    mode: 'onTouched',
  });
  const { errors, isDirty, dirtyFields } = form.formState;

  // A newer profile from elsewhere (e.g. a language switch) must not wipe unsaved edits.
  useEffect(() => {
    form.reset(toProfileFormValues(profile), { keepDirtyValues: true });
  }, [form, profile]);

  const save = useMutation({
    mutationFn: (body: UpdateProfileRequest) =>
      apiRequest('/me/profile', { method: 'PATCH', body, schema: profileSchema }),
    onSuccess: (saved) => {
      form.reset(toProfileFormValues(saved));
      queryClient.setQueryData(queryKeys.profile, saved);
      toast.success(t('saved'));
      // The sidebar shows the name from the server layout.
      router.refresh();
    },
    onError: (error) => {
      applyFieldErrors(error, PROFILE_FORM_FIELDS, form.setError);
      toast.error(apiError(error));
    },
  });

  const aboutLength = useWatch({ control: form.control, name: 'about' }).length;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void form.handleSubmit((values) => {
          const update = buildProfileUpdate(values, dirtyFields);
          if (update) save.mutate(update);
        })(event);
      }}
    >
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('email')} hint={t('emailHint')}>
          {(control) => <Input {...control} value={profile.email} readOnly disabled />}
        </FormField>
        <FormField label={t('name')} error={fieldError(errors.name?.message)}>
          {(control) => (
            <Input
              {...control}
              autoComplete="name"
              placeholder={t('namePlaceholder')}
              {...form.register('name')}
            />
          )}
        </FormField>
        <FormField label={t('headline')} error={fieldError(errors.headline?.message)}>
          {(control) => (
            <Input
              {...control}
              autoComplete="organization-title"
              placeholder={t('headlinePlaceholder')}
              {...form.register('headline')}
            />
          )}
        </FormField>
        <FormField label={t('location')} error={fieldError(errors.location?.message)}>
          {(control) => (
            <Input
              {...control}
              autoComplete="address-level2"
              placeholder={t('locationPlaceholder')}
              {...form.register('location')}
            />
          )}
        </FormField>
        <FormField
          label={t('timezone')}
          error={fieldError(errors.timezone?.message)}
          className="sm:col-span-2"
        >
          {(control) => (
            <Controller
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...control} ref={field.ref} onBlur={field.onBlur}>
                    <SelectValue placeholder={t('timezonePlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((zone) => (
                      <SelectItem key={zone.value} value={zone.value}>
                        {zone.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </FormField>
        <FormField
          label={t('about')}
          error={fieldError(errors.about?.message)}
          className="sm:col-span-2"
          aside={
            <span
              className={
                aboutLength > PROFILE_TEXT_LIMITS.about
                  ? 'text-xs text-danger tabular-nums'
                  : 'text-xs text-subtle tabular-nums'
              }
            >
              {t('counter', { count: aboutLength, max: PROFILE_TEXT_LIMITS.about })}
            </span>
          }
        >
          {(control) => (
            <Textarea
              {...control}
              rows={5}
              placeholder={t('aboutPlaceholder')}
              {...form.register('about')}
            />
          )}
        </FormField>
      </CardContent>
      <CardFooter className="justify-between">
        <p className="text-xs text-subtle">
          {t('updatedAt', {
            date: format.dateTime(new Date(profile.updatedAt), {
              dateStyle: 'medium',
              timeStyle: 'short',
            }),
          })}
        </p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            aria-disabled={!isDirty || save.isPending}
            onClick={() => {
              form.reset();
            }}
          >
            {t('reset')}
          </Button>
          <Button type="submit" aria-disabled={!isDirty} loading={save.isPending}>
            {tCommon('save')}
          </Button>
        </div>
      </CardFooter>
    </form>
  );
}
