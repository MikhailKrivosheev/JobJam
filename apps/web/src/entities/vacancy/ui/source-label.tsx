'use client';

import type { SourceKey, VacancySourceRef } from '@jobjam/shared';
import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { cn } from '@/shared/lib/cn';
import { safeExternalUrl } from '@/shared/lib/safe-url';
import { Button } from '@/shared/ui/button';
import { Tooltip } from '@/shared/ui/tooltip';

export interface SafeSourceLink {
  href: string;
  host: string;
}

/** Null for anything but an http(s) URL, whatever the data layer let through. */
export function safeSourceLink(source: Pick<VacancySourceRef, 'url'>): SafeSourceLink | null {
  const url = safeExternalUrl(source.url);
  return url ? { href: url.href, host: url.hostname.replace(/^www\./, '') } : null;
}

export function useSourceName(): (key: SourceKey | 'other') => string {
  const t = useTranslations('sources');
  return useCallback((key) => t(key), [t]);
}

/** Opens a new tab without giving it access to this one. */
export function OriginalLink({
  source,
  vacancyTitle,
  className,
}: {
  source: VacancySourceRef;
  vacancyTitle: string;
  className?: string;
}) {
  const t = useTranslations('vacancy');
  const link = safeSourceLink(source);
  if (!link) return null;
  return (
    <Tooltip content={t('openOn', { host: link.host })}>
      <Button asChild variant="secondary" size="icon-sm" className={cn('size-7', className)}>
        <a
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('openTitleOn', { title: vacancyTitle, host: link.host })}
        >
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      </Button>
    </Tooltip>
  );
}
