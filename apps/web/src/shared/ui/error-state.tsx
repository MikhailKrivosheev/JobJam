'use client';

import { CircleAlert, RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';

export function ErrorState({
  title,
  description,
  onRetry,
  retrying = false,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}) {
  const t = useTranslations('common');
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-10 text-center',
        className,
      )}
    >
      <span className="inline-flex size-11 items-center justify-center rounded-card border border-danger/30 bg-danger/10 text-danger">
        <CircleAlert aria-hidden className="size-5" />
      </span>
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-lg font-medium text-foreground">{title ?? t('errorTitle')}</p>
        <p className="text-base text-muted">{description ?? t('errorDescription')}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" loading={retrying} onClick={onRetry}>
          {!retrying && <RotateCw aria-hidden />}
          {t('retry')}
        </Button>
      )}
    </div>
  );
}
