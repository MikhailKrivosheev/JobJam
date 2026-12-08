'use client';

import {
  type AutomationSettings,
  type AutomationSettingsUpdate,
  needsAuthorization,
} from '@jobjam/shared';
import { useState } from 'react';
import { useUpdateAutomationSettings } from '@/entities/automation/api/queries';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';

/** Immediate switches (on/off, mode, sources): optimistic, with a toast on failure. */
export function useSettingsChange(settings: AutomationSettings) {
  const update = useUpdateAutomationSettings();
  const { apiError } = useErrorText();
  const [pending, setPending] = useState<{
    update: AutomationSettingsUpdate;
    done?: string;
  } | null>(null);

  function apply(change: AutomationSettingsUpdate, done?: string) {
    update.mutate(change, {
      onSuccess: () => {
        if (done) toast.success(done);
      },
      onError: (error) => {
        toast.error(apiError(error));
      },
    });
  }

  return {
    /** Applies the change, or asks first when it turns on automatic submissions. */
    request: (change: AutomationSettingsUpdate, done?: string) => {
      if (needsAuthorization(settings, change)) setPending({ update: change, done });
      else apply(change, done);
    },
    confirmOpen: pending !== null,
    confirm: () => {
      if (pending) apply(pending.update, pending.done);
      setPending(null);
    },
    cancel: () => {
      setPending(null);
    },
  };
}
