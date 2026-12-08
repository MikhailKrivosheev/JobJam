'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  APPLICATION_LANGUAGES,
  AUTOMATION_LIMITS,
  type AutomationSettings,
  COVER_LETTER_TONES,
  EMPLOYMENT_TYPES,
  type SearchProfile,
  WORK_FORMATS,
  applicationLanguageSchema,
  coverLetterToneSchema,
} from '@jobjam/shared';
import { ChevronRight, LockKeyhole } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useId } from 'react';
import { type Control, Controller, useForm, useWatch } from 'react-hook-form';
import { useUpdateAutomationSettings } from '@/entities/automation/api/queries';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card, CardFooter, CardHeader, CardTitle } from '@/shared/ui/card';
import { CheckboxGroup } from '@/shared/ui/checkbox-group';
import { ChipsInput } from '@/shared/ui/chips-input';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { Slider } from '@/shared/ui/slider';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/toaster';
import {
  dailyLimitOptions,
  existingProfileIds,
  RULE_CURRENCIES,
  rulesFormSchema,
  type RulesFormOutput,
  type RulesFormValues,
  toRulesFormValues,
} from './rules-form-schema';

function RuleRow({
  label,
  labelId,
  children,
  className,
}: {
  label: ReactNode;
  labelId?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-h-[54px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border-subtle py-2.5 last:border-b-0',
        className,
      )}
    >
      <span id={labelId} className="text-base text-foreground">
        {label}
      </span>
      {/* Stays on the right when a narrow screen wraps it under the label. */}
      <div className="ml-auto flex max-w-full min-w-0 justify-end">{children}</div>
    </div>
  );
}

/** A rule shown as a summary; its editor opens in a dialog and writes into the form. */
function SummaryRule({
  label,
  summary,
  description,
  children,
}: {
  label: string;
  summary: string;
  description: string;
  children: ReactNode;
}) {
  const t = useTranslations('autoApply.rules');
  const tCommon = useTranslations('common');
  return (
    <RuleRow label={label}>
      <Dialog>
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label={`${t('edit', { rule: label })}: ${summary}`}
            className="focus-ring inline-flex max-w-full min-w-0 items-center gap-1 rounded-item px-1.5 py-1 text-base text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <span className="truncate">{summary}</span>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-subtle" />
          </button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-5">{children}</div>
          <DialogFooter>
            <DialogClose asChild>
              <Button>{tCommon('done')}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </RuleRow>
  );
}

function ChipsRule({
  control,
  name,
  label,
  placeholder,
}: {
  control: Control<RulesFormValues, unknown, RulesFormOutput>;
  name: 'locations' | 'excludedCompanies' | 'excludedKeywords';
  label: string;
  placeholder: string;
}) {
  const tCommon = useTranslations('common');
  return (
    <FormField label={label} hint={tCommon('listHint')}>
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
              max={AUTOMATION_LIMITS.listItems}
              maxLength={AUTOMATION_LIMITS.itemLength}
            />
          )}
        />
      )}
    </FormField>
  );
}

export function RulesCard({
  settings,
  profiles,
}: {
  settings: AutomationSettings;
  /** Undefined while loading: unknown ids are then kept, not dropped. */
  profiles: readonly SearchProfile[] | undefined;
}) {
  const t = useTranslations('autoApply.rules');
  const tVacancy = useTranslations('vacancy');
  const format = useFormatter();
  const { apiError, fieldError } = useErrorText();
  const update = useUpdateAutomationSettings();
  const scoreLabelId = useId();
  const salaryLabelId = useId();

  const form = useForm({
    resolver: zodResolver(rulesFormSchema),
    defaultValues: toRulesFormValues(settings),
    mode: 'onTouched',
  });
  const { isDirty, errors } = form.formState;
  const { control } = form;

  // Switches elsewhere on the page refetch the settings: unsaved rule edits must survive that.
  useEffect(() => {
    form.reset(toRulesFormValues(settings), { keepDirtyValues: true });
  }, [form, settings]);

  const values = useWatch({ control });
  const minScore = values.minScore ?? settings.minScore;
  const workFormats = values.workFormats ?? [];
  const locations = values.locations ?? [];
  const employmentTypes = values.employmentTypes ?? [];
  const excludedCompanies = values.excludedCompanies ?? [];
  const excludedKeywords = values.excludedKeywords ?? [];
  // A deleted profile may still be listed in the rules; only existing ones count.
  const profileIds = existingProfileIds(values.searchProfileIds ?? [], profiles);
  const limitOptions = dailyLimitOptions(values.dailyLimit ?? settings.dailyLimit);
  const percent = (score: number) => format.number(score / 100, { style: 'percent' });

  const locationSummary =
    [...workFormats.map((value) => tVacancy(`workFormat.${value}`)), ...locations].join(', ') ||
    t('anyLocation');
  const employmentSummary =
    employmentTypes.map((value) => tVacancy(`employmentType.${value}`)).join(', ') ||
    t('anyEmployment');
  const profileSummary =
    (profiles ?? [])
      .filter((profile) => profileIds.includes(profile.id))
      .map((profile) => profile.name)
      .join(', ') || t('allProfiles');

  return (
    <Card>
      <form
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit((rules) => {
            const searchProfileIds = existingProfileIds(rules.searchProfileIds, profiles);
            update.mutate(
              { ...rules, searchProfileIds },
              {
                onSuccess: (saved) => {
                  form.reset(toRulesFormValues(saved));
                  toast.success(t('saved'));
                },
                onError: (error) => {
                  toast.error(apiError(error));
                },
              },
            );
          })(event);
        }}
      >
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
        </CardHeader>
        <div className="flex flex-col px-5 pt-1 pb-2">
          <RuleRow label={t('dailyLimit')}>
            <Controller
              control={control}
              name="dailyLimit"
              render={({ field }) => (
                <Select
                  value={String(field.value)}
                  onValueChange={(value) => {
                    field.onChange(Number(value));
                  }}
                >
                  <SelectTrigger
                    ref={field.ref}
                    aria-label={t('dailyLimit')}
                    size="sm"
                    className="w-auto border-transparent bg-transparent text-muted hover:bg-surface-hover"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {limitOptions.map((count) => (
                      <SelectItem key={count} value={String(count)}>
                        {t('dailyLimitValue', { count })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </RuleRow>

          <div className="flex flex-col gap-3 border-b border-border-subtle py-3.5">
            <div className="flex items-center justify-between gap-4">
              <span id={scoreLabelId} className="text-base">
                {t('minScore')}
              </span>
              <span className="text-base text-muted tabular-nums">{percent(minScore)}</span>
            </div>
            <Controller
              control={control}
              name="minScore"
              render={({ field }) => (
                <Slider
                  value={[field.value]}
                  onValueChange={([value]) => {
                    if (value !== undefined) field.onChange(value);
                  }}
                  min={0}
                  max={100}
                  step={5}
                  thumbLabels={[t('minScoreThumb')]}
                  aria-labelledby={scoreLabelId}
                />
              )}
            />
            <div className="flex justify-between text-xs text-subtle" aria-hidden>
              <span>{percent(0)}</span>
              <span>{percent(100)}</span>
            </div>
          </div>

          <RuleRow label={t('minSalary')} labelId={salaryLabelId}>
            <div className="flex flex-col items-end gap-1">
              <div className="flex gap-2">
                <Input
                  aria-labelledby={salaryLabelId}
                  aria-invalid={errors.salaryAmount ? true : undefined}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t('minSalaryAny')}
                  className="h-8 w-28 text-right"
                  {...form.register('salaryAmount')}
                />
                <Controller
                  control={control}
                  name="salaryCurrency"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        ref={field.ref}
                        aria-label={t('currency')}
                        size="sm"
                        className="w-24 sm:w-20"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {RULE_CURRENCIES.map((currency) => (
                          <SelectItem key={currency} value={currency}>
                            {currency}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              {errors.salaryAmount && (
                <p role="alert" className="text-xs text-danger">
                  {fieldError(errors.salaryAmount.message)}
                </p>
              )}
            </div>
          </RuleRow>

          <SummaryRule
            label={t('locations')}
            summary={locationSummary}
            description={t('dialogs.locations.description')}
          >
            <Controller
              control={control}
              name="workFormats"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('dialogs.locations.formats')}
                  options={WORK_FORMATS}
                  selected={field.value}
                  label={(value) => tVacancy(`workFormat.${value}`)}
                  onChange={field.onChange}
                />
              )}
            />
            <ChipsRule
              control={control}
              name="locations"
              label={t('dialogs.locations.places')}
              placeholder={t('dialogs.locations.placesPlaceholder')}
            />
          </SummaryRule>

          <SummaryRule
            label={t('employment')}
            summary={employmentSummary}
            description={t('dialogs.employment.description')}
          >
            <Controller
              control={control}
              name="employmentTypes"
              render={({ field }) => (
                <CheckboxGroup
                  legend={t('employment')}
                  legendClassName="sr-only"
                  options={EMPLOYMENT_TYPES}
                  selected={field.value}
                  label={(value) => tVacancy(`employmentType.${value}`)}
                  onChange={field.onChange}
                />
              )}
            />
          </SummaryRule>

          <SummaryRule
            label={t('excludedCompanies')}
            summary={
              excludedCompanies.length > 0
                ? t('companiesCount', { count: excludedCompanies.length })
                : t('noneExcluded')
            }
            description={t('dialogs.excludedCompanies.description')}
          >
            <ChipsRule
              control={control}
              name="excludedCompanies"
              label={t('excludedCompanies')}
              placeholder={t('dialogs.excludedCompanies.placeholder')}
            />
          </SummaryRule>

          <SummaryRule
            label={t('excludedKeywords')}
            summary={
              excludedKeywords.length > 0
                ? t('keywordsCount', { count: excludedKeywords.length })
                : t('noneExcluded')
            }
            description={t('dialogs.excludedKeywords.description')}
          >
            <ChipsRule
              control={control}
              name="excludedKeywords"
              label={t('excludedKeywords')}
              placeholder={t('dialogs.excludedKeywords.placeholder')}
            />
          </SummaryRule>

          <SummaryRule
            label={t('profiles')}
            summary={profileSummary}
            description={t('dialogs.profiles.description')}
          >
            {profiles && profiles.length > 0 ? (
              <Controller
                control={control}
                name="searchProfileIds"
                render={({ field }) => (
                  <CheckboxGroup
                    legend={t('profiles')}
                    legendClassName="sr-only"
                    options={profiles.map((profile) => profile.id)}
                    selected={field.value}
                    label={(id) => profiles.find((profile) => profile.id === id)?.name ?? id}
                    onChange={field.onChange}
                  />
                )}
              />
            ) : (
              <p className="text-base text-muted">{t('dialogs.profiles.empty')}</p>
            )}
          </SummaryRule>

          <RuleRow label={t('language')}>
            <Controller
              control={control}
              name="applicationLanguage"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    const language = applicationLanguageSchema.safeParse(value);
                    if (language.success) field.onChange(language.data);
                  }}
                >
                  <SelectTrigger
                    ref={field.ref}
                    aria-label={t('language')}
                    size="sm"
                    className="w-auto border-transparent bg-transparent text-muted hover:bg-surface-hover"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {APPLICATION_LANGUAGES.map((language) => (
                      <SelectItem key={language} value={language}>
                        {t(`languages.${language}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </RuleRow>

          <RuleRow label={t('tone')}>
            <Controller
              control={control}
              name="coverLetter.tone"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    const tone = coverLetterToneSchema.safeParse(value);
                    if (tone.success) field.onChange(tone.data);
                  }}
                >
                  <SelectTrigger
                    ref={field.ref}
                    aria-label={t('tone')}
                    size="sm"
                    className="w-auto border-transparent bg-transparent text-muted hover:bg-surface-hover"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {COVER_LETTER_TONES.map((tone) => (
                      <SelectItem key={tone} value={tone}>
                        {t(`tones.${tone}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </RuleRow>

          <FormField
            label={t('instructions')}
            error={fieldError(errors.coverLetter?.customInstructions?.message)}
            className="border-b border-border-subtle py-3.5 [&_label]:text-base [&_label]:font-normal"
          >
            {(field) => (
              <Textarea
                {...field}
                rows={2}
                maxLength={AUTOMATION_LIMITS.customInstructions}
                placeholder={t('instructionsPlaceholder')}
                {...form.register('coverLetter.customInstructions')}
              />
            )}
          </FormField>

          <p className="flex items-start gap-2 py-4 text-sm text-muted">
            <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('safety')}
          </p>
        </div>
        <CardFooter>
          <Button
            variant="ghost"
            aria-disabled={!isDirty || update.isPending}
            onClick={() => {
              // With values RHF skips the native form reset, which makes the slider grab focus.
              form.reset(toRulesFormValues(settings));
            }}
          >
            {t('reset')}
          </Button>
          <Button type="submit" aria-disabled={!isDirty} loading={update.isPending}>
            {t('save')}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
