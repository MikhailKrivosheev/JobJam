'use client';

import {
  APPLICATION_STATUSES,
  type ApplicationDetails,
  applicationStatusSchema,
} from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { useChangeApplicationStatus } from '@/entities/application/api/queries';
import { STATUS_TONE } from '@/entities/application/model/status';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { StatusDot } from '@/shared/ui/status-dot';
import { toast } from '@/shared/ui/toaster';

export function ApplicationStatusSelect({
  application,
}: {
  application: Pick<ApplicationDetails, 'id' | 'status'>;
}) {
  const t = useTranslations('applications.details');
  const tStatus = useTranslations('application.status');
  const change = useChangeApplicationStatus(application.id);

  return (
    <Select
      // Shows the requested status while the change is on its way; changes queue up by `scope`.
      value={change.isPending ? change.variables.status : application.status}
      onValueChange={(value) => {
        const status = applicationStatusSchema.safeParse(value);
        if (!status.success || status.data === application.status) return;
        change.mutate(
          { status: status.data },
          {
            onSuccess: () => {
              toast.success(t('statusChanged', { status: tStatus(status.data) }));
            },
          },
        );
      }}
    >
      <SelectTrigger aria-label={t('changeStatus')} className="w-full sm:w-60">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {APPLICATION_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            <span className="inline-flex items-center gap-2">
              <StatusDot tone={STATUS_TONE[status]} />
              {tStatus(status)}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
