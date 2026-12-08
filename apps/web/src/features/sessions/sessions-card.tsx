'use client';

import type { SessionInfo } from '@jobjam/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Globe, Monitor, MonitorSmartphone, Smartphone } from 'lucide-react';
import { useFormatter, useNow, useTranslations } from 'next-intl';
import { type MouseEvent, useRef, useState } from 'react';
import { ApiError } from '@/shared/api/api-error';
import { apiRequest } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';
import { useAfterSignOut } from '@/shared/api/use-after-sign-out';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { Alert } from '@/shared/ui/alert';
import { ConfirmDialog } from '@/shared/ui/alert-dialog';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { Skeleton } from '@/shared/ui/skeleton';
import { toast } from '@/shared/ui/toaster';
import { type DeviceKind, deviceLabel, parseUserAgent } from './describe-session';
import { useSessions } from './use-sessions';

const DEVICE_ICONS: Record<DeviceKind, typeof Monitor> = {
  desktop: Monitor,
  mobile: Smartphone,
  unknown: Globe,
};

export function SessionsCard() {
  const t = useTranslations('settings.sessions');
  const tCommon = useTranslations('common');
  const sessions = useSessions();
  // The target outlives `open`, so the dialog text does not change during its close animation.
  const [target, setTarget] = useState<SessionInfo | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <Card aria-busy={sessions.isPending || undefined}>
      <CardHeader className="pb-2">
        <div>
          <CardTitle ref={titleRef} tabIndex={-1} className="focus:outline-none">
            {t('title')}
          </CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </div>
      </CardHeader>
      {sessions.isPending ? (
        <ul className="flex flex-col px-5 pb-2">
          <li className="sr-only">{tCommon('loading')}</li>
          {Array.from({ length: 3 }, (_, index) => (
            <li
              key={index}
              className="flex items-center gap-3 border-b border-border-subtle py-3 last:border-0"
            >
              <Skeleton className="size-9 shrink-0" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
            </li>
          ))}
        </ul>
      ) : sessions.isError ? (
        <ErrorState
          onRetry={() => {
            void sessions.refetch();
          }}
          retrying={sessions.isFetching}
        />
      ) : sessions.data.length === 0 ? (
        <EmptyState
          icon={MonitorSmartphone}
          title={t('emptyTitle')}
          description={t('emptyDescription')}
        />
      ) : (
        <ul className="flex flex-col px-5 pb-2">
          {sessions.data.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              onRevoke={(event) => {
                openerRef.current = event.currentTarget;
                setTarget(session);
                setDialogOpen(true);
              }}
            />
          ))}
        </ul>
      )}
      <RevokeDialog
        session={target}
        open={dialogOpen}
        onClose={(rowGone) => {
          // The row disappears after the refetch, so focus goes straight to the card title.
          if (rowGone) openerRef.current = null;
          setDialogOpen(false);
        }}
        // The revoked row may already be gone from the refetched list; then the card title.
        returnFocusTo={() =>
          openerRef.current?.isConnected ? openerRef.current : titleRef.current
        }
      />
    </Card>
  );
}

function SessionRow({
  session,
  onRevoke,
}: {
  session: SessionInfo;
  onRevoke: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const t = useTranslations('settings.sessions');
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const device = parseUserAgent(session.userAgent);
  const label = deviceLabel(device) ?? t('unknownDevice');
  const Icon = DEVICE_ICONS[device.kind];
  const meta = [
    session.ip ? t('ip', { ip: session.ip }) : null,
    t('lastActive', { time: format.relativeTime(new Date(session.lastSeenAt), now) }),
    t('signedIn', {
      date: format.dateTime(new Date(session.createdAt), { dateStyle: 'medium' }),
    }),
  ].filter((part): part is string => part !== null);

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border-subtle py-3 last:border-0">
      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-raised text-muted">
        <Icon aria-hidden className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-2 text-base font-medium">
          <span className="truncate">{label}</span>
          {session.current && <Badge variant="success">{t('current')}</Badge>}
        </p>
        <p className="text-xs text-subtle">{meta.join(' · ')}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        aria-label={session.current ? undefined : t('revokeDevice', { device: label })}
        onClick={onRevoke}
      >
        {session.current ? t('logoutHere') : t('revoke')}
      </Button>
    </li>
  );
}

function RevokeDialog({
  session,
  open,
  onClose,
  returnFocusTo,
}: {
  session: SessionInfo | null;
  open: boolean;
  onClose: (rowGone: boolean) => void;
  returnFocusTo: () => HTMLElement | null;
}) {
  const t = useTranslations('settings.sessions');
  const { apiError } = useErrorText();
  const queryClient = useQueryClient();
  const afterSignOut = useAfterSignOut();

  const revoke = useMutation({
    mutationFn: (target: SessionInfo) =>
      apiRequest(`/auth/sessions/${encodeURIComponent(target.id)}`, { method: 'DELETE' }),
    onSuccess: (_, target) => {
      if (target.current) {
        afterSignOut();
        return;
      }
      toast.success(t('revoked'));
      close(true);
    },
    onError: (error) => {
      // Already revoked or expired elsewhere: the list is simply stale.
      if (error instanceof ApiError && error.code === 'NOT_FOUND') close(true);
    },
    // After signing out the cache is cleared; refetching would only produce another 401.
    onSettled: (_data, _error, target) =>
      target.current ? undefined : queryClient.invalidateQueries({ queryKey: queryKeys.sessions }),
  });

  function close(rowGone = false) {
    revoke.reset();
    onClose(rowGone);
  }

  const current = session?.current ?? false;
  const device = session
    ? (deviceLabel(parseUserAgent(session.userAgent)) ?? t('unknownDevice'))
    : '';

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title={current ? t('confirmCurrentTitle') : t('confirmTitle')}
      description={current ? t('confirmCurrentDescription') : t('confirmDescription', { device })}
      confirmLabel={current ? t('confirmCurrentAction') : t('confirmAction')}
      destructive
      returnFocusTo={returnFocusTo}
      loading={revoke.isPending || (current && revoke.isSuccess)}
      onConfirm={() => {
        if (session) revoke.mutate(session);
      }}
    >
      {revoke.isError && <Alert>{apiError(revoke.error)}</Alert>}
    </ConfirmDialog>
  );
}
