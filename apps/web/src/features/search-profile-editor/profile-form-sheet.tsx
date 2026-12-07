'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  EMPLOYMENT_TYPES,
  LANGUAGE_LEVELS,
  languageLevelSchema,
  SEARCH_FREQUENCIES,
  SEARCH_PROFILE_LIMITS,
  type SearchProfile,
  SENIORITY_LEVELS,
  SOURCE_KEYS,
  searchFrequencySchema,
  WORK_FORMATS,
} from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { type Control, Controller, useForm } from 'react-hook-form';
import {
  useCreateSearchProfile,
  useUpdateSearchProfile,
} from '@/entities/search-profile/api/queries';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { ConfirmDialog } from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';
import { CheckboxGroup } from '@/shared/ui/checkbox-group';
import { ChipsInput } from '@/shared/ui/chips-input';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/ui/sheet';
import { toast } from '@/shared/ui/toaster';
import {
  PROFILE_CURRENCIES,
  type ProfileFormOutput,
  profileFormSchema,
  type ProfileFormValues,
  toProfileFormValues,
} from './profile-form-schema';

const PROFILE_SOURCES = SOURCE_KEYS.filter((key) => key !== 'mock');
// "Native" is not a requirement a vacancy states for English.
const ENGLISH_LEVELS = LANGUAGE_LEVELS.filter((level) => level !== 'native');
const ANY = 'any';

type ListField = 'titles' | 'keywords' | 'technologies' | 'excludedKeywords' | 'locations';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 border-b border-border-subtle pb-6 last:border-b-0 last:pb-1">
      <legend className="mb-4 text-base font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

function ListInput({
  control,
  name,
  label,
  placeholder,
  error,
}: {
  control: Control<ProfileFormValues, unknown, ProfileFormOutput>;
  name: ListField;
  label: string;
  placeholder: string;
  error?: string;
}) {
  const tCommon = useTranslations('common');
  return (
    <FormField label={label} hint={tCommon('listHint')} error={error}>
      {(field) => (
        <Controller
          control={control}
          name={name}
          render={({ field: { value, onChange, onBlur } }) => (
            <ChipsInput
              {...field}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              placeholder={placeholder}
              max={SEARCH_PROFILE_LIMITS.listItems}
              maxLength={SEARCH_PROFILE_LIMITS.itemLength}
            />
          )}
        />
      )}
    </FormField>
  );
}

function ProfileForm({
  profile,
  onDone,
  onCancel,
  onDirtyChange,
}: {
  profile: SearchProfile | null;
  /** After a successful save. */
  onDone: () => void;
  /** "Cancel": the sheet asks first if there are unsaved changes. */
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const t = useTranslations('searchProfiles.form');
  const tProfiles = useTranslations('searchProfiles');
  const tVacancy = useTranslations('vacancy');
  const tCommon = useTranslations('common');
  const sourceName = useSourceName();
  const { apiError, fieldError } = useErrorText();
  const create = useCreateSearchProfile();
  const update = useUpdateSearchProfile();
  const pending = create.isPending || update.isPending;
  const form = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toProfileFormValues(profile),
    mode: 'onTouched',
  });
  const { errors, isDirty } = form.formState;
  const { control } = form;

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        void form.handleSubmit((input) => {
          const onError = (error: unknown) => {
            toast.error(apiError(error));
          };
          if (profile) {
            update.mutate(
              { id: profile.id, update: input },
              {
                onSuccess: (saved) => {
                  toast.success(t('updated', { name: saved.name }));
                  onDone();
                },
                onError,
              },
            );
          } else {
            create.mutate(input, {
              onSuccess: (created) => {
                toast.success(t('created', { name: created.name }));
                onDone();
              },
              onError,
            });
          }
        })(event);
      }}
    >
      <SheetBody className="flex flex-col gap-6 py-5">
        <Section title={t('main')}>
          <FormField label={t('name')} error={fieldError(errors.name?.message)}>
            {(field) => (
              <Input
                {...field}
                maxLength={SEARCH_PROFILE_LIMITS.name}
                placeholder={t('namePlaceholder')}
                {...form.register('name')}
              />
            )}
          </FormField>
          <FormField label={t('frequency')}>
            {(field) => (
              <Controller
                control={control}
                name="frequency"
                render={({ field: { value, onChange, ref } }) => (
                  <Select
                    value={value}
                    onValueChange={(next) => {
                      const frequency = searchFrequencySchema.safeParse(next);
                      if (frequency.success) onChange(frequency.data);
                    }}
                  >
                    <SelectTrigger {...field} ref={ref}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEARCH_FREQUENCIES.map((frequency) => (
                        <SelectItem key={frequency} value={frequency}>
                          {tProfiles(`frequency.${frequency}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </FormField>
          <div className="flex flex-col gap-1.5">
            <Controller
              control={control}
              name="sources"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('sources')}
                  options={PROFILE_SOURCES}
                  selected={field.value}
                  label={sourceName}
                  onChange={field.onChange}
                  className="grid grid-cols-2 gap-x-4 sm:grid-cols-3"
                  legendClassName="mb-2.5"
                />
              )}
            />
            <p className="text-xs text-subtle">{t('sourcesHint')}</p>
          </div>
        </Section>

        <Section title={t('search')}>
          <ListInput
            control={control}
            name="titles"
            label={t('titles')}
            placeholder={t('titlesPlaceholder')}
            error={fieldError(errors.titles?.message)}
          />
          <ListInput
            control={control}
            name="technologies"
            label={t('technologies')}
            placeholder={t('technologiesPlaceholder')}
          />
          <ListInput
            control={control}
            name="keywords"
            label={t('keywords')}
            placeholder={t('keywordsPlaceholder')}
          />
          <ListInput
            control={control}
            name="excludedKeywords"
            label={t('excludedKeywords')}
            placeholder={t('excludedKeywordsPlaceholder')}
          />
        </Section>

        <Section title={t('conditions')}>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_7rem]">
            <FormField label={t('salaryMin')} error={fieldError(errors.salaryMin?.message)}>
              {(field) => (
                <Input
                  {...field}
                  inputMode="numeric"
                  autoComplete="off"
                  {...form.register('salaryMin')}
                />
              )}
            </FormField>
            <FormField label={t('salaryMax')} error={fieldError(errors.salaryMax?.message)}>
              {(field) => (
                <Input
                  {...field}
                  inputMode="numeric"
                  autoComplete="off"
                  {...form.register('salaryMax')}
                />
              )}
            </FormField>
            <FormField label={t('currency')} error={fieldError(errors.currency?.message)}>
              {(field) => (
                <Controller
                  control={control}
                  name="currency"
                  render={({ field: { value, onChange, ref } }) => (
                    <Select value={value} onValueChange={onChange}>
                      <SelectTrigger {...field} ref={ref}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PROFILE_CURRENCIES.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              )}
            </FormField>
          </div>
          <ListInput
            control={control}
            name="locations"
            label={t('locations')}
            placeholder={t('locationsPlaceholder')}
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <Controller
              control={control}
              name="workFormats"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('workFormats')}
                  options={WORK_FORMATS}
                  selected={field.value}
                  label={(value) => tVacancy(`workFormat.${value}`)}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="employmentTypes"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('employmentTypes')}
                  options={EMPLOYMENT_TYPES}
                  selected={field.value}
                  label={(value) => tVacancy(`employmentType.${value}`)}
                  onChange={field.onChange}
                />
              )}
            />
            <Controller
              control={control}
              name="seniority"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('seniority')}
                  options={SENIORITY_LEVELS}
                  selected={field.value}
                  label={(value) => tVacancy(`seniority.${value}`)}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <FormField label={t('englishLevel')}>
            {(field) => (
              <Controller
                control={control}
                name="englishLevel"
                render={({ field: { value, onChange, ref } }) => (
                  <Select
                    value={value ?? ANY}
                    onValueChange={(next) => {
                      onChange(languageLevelSchema.safeParse(next).data ?? null);
                    }}
                  >
                    <SelectTrigger {...field} ref={ref} className="sm:w-60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ANY}>{t('anyLevel')}</SelectItem>
                      {ENGLISH_LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>
                          {level}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            )}
          </FormField>
        </Section>
      </SheetBody>
      <SheetFooter>
        <Button variant="ghost" onClick={onCancel} aria-disabled={pending}>
          {tCommon('cancel')}
        </Button>
        <Button type="submit" loading={pending} aria-disabled={profile !== null && !isDirty}>
          {profile ? t('save') : t('create')}
        </Button>
      </SheetFooter>
    </form>
  );
}

/**
 * Create (`profile` = null) or edit a profile in a side panel; focus returns to the opener.
 * Give it a new `key` per opening so the form starts from the profile's current values.
 */
export function ProfileFormSheet({
  open,
  profile,
  onOpenChange,
  fallbackFocus,
}: {
  open: boolean;
  profile: SearchProfile | null;
  onOpenChange: (open: boolean) => void;
  /** Used when the opener is gone, e.g. a menu item that closed with its menu. */
  fallbackFocus?: () => HTMLElement | null;
}) {
  const t = useTranslations('searchProfiles.form');
  const opener = useRef<HTMLElement | null>(null);
  const dirty = useRef(false);
  const editingFocus = useRef<HTMLElement | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);

  // Esc, a click outside, the close button and "Cancel" all come here: unsaved work is not lost silently.
  const requestClose = () => {
    if (!dirty.current) {
      onOpenChange(false);
      return;
    }
    // "Keep editing" returns to the field the user was in.
    editingFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setConfirmingDiscard(true);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else requestClose();
      }}
    >
      <SheetContent
        className="sm:max-w-2xl"
        onOpenAutoFocus={() => {
          opener.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = opener.current?.isConnected ? opener.current : fallbackFocus?.();
          (target ?? document.getElementById('main'))?.focus();
        }}
      >
        <SheetHeader>
          <SheetTitle>
            {profile ? t('editTitle', { name: profile.name }) : t('createTitle')}
          </SheetTitle>
          <SheetDescription>{t('description')}</SheetDescription>
        </SheetHeader>
        <ProfileForm
          profile={profile}
          onDone={() => {
            onOpenChange(false);
          }}
          onCancel={requestClose}
          onDirtyChange={onDirtyChange}
        />
        <ConfirmDialog
          open={confirmingDiscard}
          onOpenChange={setConfirmingDiscard}
          title={t('discard.title')}
          description={t('discard.description')}
          confirmLabel={t('discard.confirm')}
          cancelLabel={t('discard.cancel')}
          destructive
          returnFocusTo={() => editingFocus.current}
          onConfirm={() => {
            setConfirmingDiscard(false);
            onOpenChange(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
