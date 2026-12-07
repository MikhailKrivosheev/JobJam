'use client';

import { EMPLOYMENT_TYPES, type SourceKey, WORK_FORMATS } from '@jobjam/shared';
import { SlidersHorizontal } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useId, useState } from 'react';
import {
  clearPanelFilters,
  countActiveFilters,
  type VacancyFilters,
} from '@/entities/vacancy/model/list-params';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet';
import { Slider } from '@/shared/ui/slider';

const FILTER_SOURCES: readonly SourceKey[] = [
  'hh',
  'habr',
  'telegram',
  'greenhouse',
  'lever',
  'ashby',
];
const CURRENCIES = ['RUB', 'USD', 'EUR'] as const;
// Until the search profile knows the user's stack (Phase 4), offer the most common ones.
const POPULAR_SKILLS = [
  'React',
  'TypeScript',
  'JavaScript',
  'Next.js',
  'Vue',
  'Angular',
  'Node.js',
  'Python',
  'Go',
  'GraphQL',
  'PostgreSQL',
  'Docker',
  'Kubernetes',
  'Jest',
] as const;

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function CheckboxGroup<T extends string>({
  legend,
  options,
  selected,
  label,
  onChange,
}: {
  legend: string;
  options: readonly T[];
  selected: readonly T[];
  label: (value: T) => string;
  onChange: (next: T[]) => void;
}) {
  const id = useId();
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-medium">{legend}</legend>
      {options.map((value) => (
        <div key={value} className="flex items-center gap-2.5">
          <Checkbox
            id={`${id}-${value}`}
            checked={selected.includes(value)}
            onCheckedChange={() => {
              onChange(toggle(selected, value));
            }}
          />
          <Label htmlFor={`${id}-${value}`} className="font-normal text-foreground/90">
            {label(value)}
          </Label>
        </div>
      ))}
    </fieldset>
  );
}

function Section({ children }: { children: ReactNode }) {
  return (
    <div className="border-b border-border-subtle py-5 first:pt-1 last:border-0">{children}</div>
  );
}

export function FiltersSheet({
  filters,
  onApply,
}: {
  filters: VacancyFilters;
  onApply: (next: VacancyFilters) => void;
}) {
  const t = useTranslations('vacancies.filters');
  const tVacancy = useTranslations('vacancy');
  const format = useFormatter();
  const sourceName = useSourceName();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const [salaryText, setSalaryText] = useState('');
  const active = countActiveFilters(filters);
  const minScore = draft.minScore ?? 0;
  // Skills that came from a link stay visible, so they can be removed one by one.
  const skillOptions = [...new Set([...POPULAR_SKILLS, ...filters.skills, ...draft.skills])];

  function onOpenChange(next: boolean) {
    if (next) {
      setDraft(filters);
      setSalaryText(filters.salaryMin === undefined ? '' : String(filters.salaryMin));
    }
    setOpen(next);
  }

  function setSalary(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, 9);
    setSalaryText(digits);
    const value = Number(digits);
    setDraft((current) => {
      const next = { ...current };
      delete next.salaryMin;
      return value > 0 ? { ...next, salaryMin: value, currency: next.currency ?? 'RUB' } : next;
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button className="shrink-0">
          <SlidersHorizontal aria-hidden />
          {t('open')}
          {active > 0 && (
            <Badge className="ml-0.5 h-5 min-w-5 justify-center rounded-full border-transparent bg-primary-foreground/20 px-1.5 text-primary-foreground">
              <span className="sr-only">{t('activeCount', { count: active })}</span>
              <span aria-hidden>{active}</span>
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('title')}</SheetTitle>
          <SheetDescription>{t('description')}</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <Section>
            <CheckboxGroup
              legend={t('source')}
              options={FILTER_SOURCES}
              selected={draft.sources}
              label={sourceName}
              onChange={(sources) => {
                setDraft({ ...draft, sources });
              }}
            />
          </Section>
          <Section>
            <div className="grid gap-6 sm:grid-cols-2">
              <CheckboxGroup
                legend={t('format')}
                options={WORK_FORMATS}
                selected={draft.workFormats}
                label={(value) => tVacancy(`workFormat.${value}`)}
                onChange={(workFormats) => {
                  setDraft({ ...draft, workFormats });
                }}
              />
              <CheckboxGroup
                legend={t('employment')}
                options={EMPLOYMENT_TYPES}
                selected={draft.employmentTypes}
                label={(value) => tVacancy(`employmentType.${value}`)}
                onChange={(employmentTypes) => {
                  setDraft({ ...draft, employmentTypes });
                }}
              />
            </div>
          </Section>
          <Section>
            <div className="flex items-end gap-2">
              <FormField label={t('salary')} className="flex-1">
                {(control) => (
                  <Input
                    {...control}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={t('salaryPlaceholder')}
                    value={salaryText}
                    onChange={(event) => {
                      setSalary(event.target.value);
                    }}
                  />
                )}
              </FormField>
              <Select
                value={draft.currency ?? 'RUB'}
                onValueChange={(currency) => {
                  setDraft({ ...draft, currency });
                }}
              >
                <SelectTrigger aria-label={t('currency')} className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((code) => (
                    <SelectItem key={code} value={code}>
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Section>
          <Section>
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium">{t('minScore')}</span>
              <span className="text-sm text-muted tabular-nums">
                {minScore === 0
                  ? t('minScoreAny')
                  : format.number(minScore / 100, { style: 'percent' })}
              </span>
            </div>
            <Slider
              value={[minScore]}
              step={5}
              thumbLabels={[t('minScore')]}
              onValueChange={([value]) => {
                setDraft((current) => {
                  const next = { ...current };
                  delete next.minScore;
                  return value ? { ...next, minScore: value } : next;
                });
              }}
            />
          </Section>
          <Section>
            <fieldset>
              <legend className="mb-3 text-sm font-medium">{t('skills')}</legend>
              <div className="flex flex-wrap gap-2">
                {skillOptions.map((skill) => {
                  const on = draft.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setDraft({ ...draft, skills: toggle(draft.skills, skill) });
                      }}
                      className={cn(
                        'focus-ring h-7 rounded-control border px-2.5 text-xs font-medium transition-colors',
                        on
                          ? 'border-primary bg-primary-soft text-primary-text'
                          : 'border-transparent bg-surface-raised text-foreground/85 hover:bg-surface-hover',
                      )}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </Section>
        </SheetBody>
        <SheetFooter className="justify-between">
          <Button
            variant="ghost"
            disabled={countActiveFilters(draft) === 0}
            onClick={() => {
              setDraft(clearPanelFilters(draft));
              setSalaryText('');
            }}
          >
            {t('reset')}
          </Button>
          <Button
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            {t('apply')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
