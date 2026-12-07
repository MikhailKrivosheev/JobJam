'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { APPLICATION_NOTE_MAX, applicationNoteInputSchema } from '@jobjam/shared';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import { useAddApplicationNote } from '@/entities/application/api/queries';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { FormField } from '@/shared/ui/form-field';
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/toaster';

export function ApplicationNoteForm({ applicationId }: { applicationId: string }) {
  const t = useTranslations('applications.details');
  const { apiError, fieldError } = useErrorText();
  const add = useAddApplicationNote(applicationId);
  const form = useForm({
    resolver: zodResolver(applicationNoteInputSchema),
    defaultValues: { text: '' },
  });
  const length = useWatch({ control: form.control, name: 'text' }).length;

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        void form.handleSubmit((input) => {
          add.mutate(input, {
            onSuccess: () => {
              form.reset();
              toast.success(t('noteAdded'));
            },
            onError: (error) => {
              toast.error(apiError(error));
            },
          });
        })(event);
      }}
    >
      <FormField
        label={<span className="sr-only">{t('noteLabel')}</span>}
        error={fieldError(form.formState.errors.text?.message)}
        aside={
          length > 0 && (
            <span
              className={cn(
                'text-xs tabular-nums',
                length > APPLICATION_NOTE_MAX ? 'text-danger' : 'text-subtle',
              )}
            >
              {t('noteCounter', { count: length, max: APPLICATION_NOTE_MAX })}
            </span>
          )
        }
      >
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            placeholder={t('notePlaceholder')}
            {...form.register('text')}
          />
        )}
      </FormField>
      <Button
        type="submit"
        variant="outline"
        size="sm"
        className="self-end"
        loading={add.isPending}
      >
        {!add.isPending && <Plus aria-hidden />}
        {t('addNote')}
      </Button>
    </form>
  );
}
