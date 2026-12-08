'use client';

import {
  AUTOMATION_MODES,
  type AutomationMode,
  type AutomationSettings,
  type AutomationStatus,
  automationModeSchema,
  type IntegrationInfo,
} from '@jobjam/shared';
import { Bot, Hand, ShieldCheck, Workflow } from 'lucide-react';
import Link from 'next/link';
import { useFormatter, useLocale, useNow, useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { SourceMark } from '@/entities/integration/ui/source-mark';
import { useSourceName } from '@/entities/vacancy/ui/source-label';
import { toggleItem } from '@/shared/lib/list-items';
import { relativeTimeShort } from '@/shared/lib/relative-time';
import { ConfirmDialog } from '@/shared/ui/alert-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { RadioCard, RadioCards } from '@/shared/ui/radio-cards';
import { Switch } from '@/shared/ui/switch';
import { useSettingsChange } from './use-settings-change';

function AuthorizationDialog({
  open,
  limit,
  onConfirm,
  onCancel,
  returnFocusTo,
}: {
  open: boolean;
  limit: number;
  onConfirm: () => void;
  onCancel: () => void;
  returnFocusTo: () => HTMLElement | null;
}) {
  const t = useTranslations('autoApply.confirm');
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={t('title')}
      description={t('description', { limit })}
      confirmLabel={t('confirm')}
      onConfirm={onConfirm}
      returnFocusTo={returnFocusTo}
    />
  );
}

/** The mockup's "Auto Apply · Enabled" card in the page header, plus today's count. */
export function MasterSwitchCard({
  settings,
  status,
}: {
  settings: AutomationSettings;
  status: AutomationStatus | undefined;
}) {
  const t = useTranslations('autoApply.master');
  const format = useFormatter();
  const locale = useLocale();
  const now = useNow({ updateInterval: 60_000 });
  const change = useSettingsChange(settings);
  const switchRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();

  return (
    <div className="flex min-h-[72px] items-center gap-4 rounded-card border border-border-subtle bg-surface px-5 py-3 max-sm:w-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <span id={labelId} className="text-lg font-medium">
          {t('title')}
        </span>
        {status && (
          <span className="text-xs text-subtle">
            {t('today', { count: status.appliedToday, limit: status.dailyLimit })}
            {status.lastRunAt &&
              ` · ${t('lastRun', { time: relativeTimeShort(format, locale, status.lastRunAt, now) })}`}
          </span>
        )}
      </div>
      <span className="text-sm text-muted" aria-hidden>
        {settings.enabled ? t('on') : t('off')}
      </span>
      <Switch
        ref={switchRef}
        aria-labelledby={labelId}
        checked={settings.enabled}
        size="lg"
        onCheckedChange={(enabled) => {
          change.request({ enabled }, enabled ? t('turnedOn') : t('turnedOff'));
        }}
      />
      <AuthorizationDialog
        open={change.confirmOpen}
        limit={settings.dailyLimit}
        onConfirm={change.confirm}
        onCancel={change.cancel}
        returnFocusTo={() => switchRef.current}
      />
    </div>
  );
}

const MODE_ICONS = { manual: Hand, assisted: Workflow, automatic: Bot } as const;

export function ModeCard({ settings }: { settings: AutomationSettings }) {
  const t = useTranslations('autoApply.mode');
  const change = useSettingsChange(settings);
  const groupRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  return (
    <Card>
      <CardHeader>
        <CardTitle id={titleId}>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <RadioCards
          ref={groupRef}
          aria-labelledby={titleId}
          value={settings.mode}
          onValueChange={(value) => {
            const mode = automationModeSchema.safeParse(value);
            if (!mode.success) return;
            change.request({ mode: mode.data }, t('changed', { mode: t(`${mode.data}.title`) }));
          }}
        >
          {AUTOMATION_MODES.map((mode: AutomationMode) => {
            const Icon = MODE_ICONS[mode];
            return (
              <RadioCard
                key={mode}
                value={mode}
                icon={<Icon aria-hidden />}
                title={t(`${mode}.title`)}
                description={t(`${mode}.description`)}
              />
            );
          })}
        </RadioCards>
      </CardContent>
      <AuthorizationDialog
        open={change.confirmOpen}
        limit={settings.dailyLimit}
        onConfirm={change.confirm}
        onCancel={change.cancel}
        returnFocusTo={() =>
          groupRef.current?.querySelector<HTMLElement>('[data-state="checked"]') ?? null
        }
      />
    </Card>
  );
}

/** Sources the agent may use. None is connected yet, and the card says so plainly. */
export function SourcesCard({
  settings,
  integrations,
}: {
  settings: AutomationSettings;
  integrations: readonly IntegrationInfo[];
}) {
  const t = useTranslations('autoApply.sources');
  const sourceName = useSourceName();
  const change = useSettingsChange(settings);
  const available = integrations.filter((integration) => integration.status !== 'coming_soon');
  const connected = available.some((integration) => integration.status === 'connected');

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1 pt-3">
        {!connected && (
          <p className="mb-2 flex items-start gap-2 rounded-control border border-warning/25 bg-warning/8 px-3 py-2.5 text-sm text-foreground/90">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              {t('noneConnected')}{' '}
              <Link
                href="/integrations"
                className="focus-ring rounded-mark font-medium text-primary-text underline-offset-2 hover:underline"
              >
                {t('toIntegrations')}
              </Link>
            </span>
          </p>
        )}
        <ul className="flex flex-col">
          {available.map((integration) => {
            // A source without an apply API can never be used by the agent, so it cannot be allowed.
            const canApply = integration.plannedCapabilities.apply;
            const allowed = canApply && settings.sources.includes(integration.key);
            const name = sourceName(integration.key);
            const reasonId = `source-reason-${integration.key}`;
            return (
              <li key={integration.key} className="flex min-h-12 items-center gap-3 py-1.5">
                <SourceMark source={integration.key} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base">{name}</span>
                  <span id={reasonId} className="text-xs text-subtle">
                    {integration.status === 'connected' ? null : t('notConnected')}
                    {!canApply && ` · ${t('applyUnsupported')}`}
                  </span>
                </div>
                {canApply && (
                  <span className="text-sm text-muted" aria-hidden>
                    {allowed ? t('allowed') : t('blocked')}
                  </span>
                )}
                <Switch
                  size="lg"
                  aria-label={t('toggle', { source: name })}
                  aria-describedby={reasonId}
                  checked={allowed}
                  disabled={!canApply}
                  onCheckedChange={() => {
                    change.request({ sources: toggleItem(settings.sources, integration.key) });
                  }}
                />
              </li>
            );
          })}
        </ul>
        <p className="pt-2 text-xs text-subtle">{t('more')}</p>
      </CardContent>
    </Card>
  );
}
