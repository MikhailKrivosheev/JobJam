import type { SourceKey } from '@jobjam/shared';
import { Rss } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

// Neutral letter marks in token colors: no third-party logos are bundled.
const MARKS: Record<SourceKey, { text: string; tone: string }> = {
  hh: { text: 'hh', tone: 'bg-danger/15 text-danger' },
  habr: { text: 'Хк', tone: 'bg-info/15 text-info' },
  telegram: { text: 'TG', tone: 'bg-info/15 text-info' },
  linkedin: { text: 'in', tone: 'bg-info/15 text-info' },
  indeed: { text: 'id', tone: 'bg-primary-soft text-primary-text' },
  greenhouse: { text: 'GH', tone: 'bg-secondary-soft text-success' },
  lever: { text: 'LV', tone: 'bg-surface-hover text-foreground' },
  ashby: { text: 'AS', tone: 'bg-primary-soft text-primary-text' },
  rss: { text: '', tone: 'bg-warning/15 text-warning' },
  mock: { text: 'T', tone: 'bg-surface-hover text-muted' },
};

/** Decorative: the source name is always next to it. */
export function SourceMark({
  source,
  size = 'sm',
  className,
}: {
  source: SourceKey;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const mark = MARKS[source];
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-semibold select-none',
        size === 'sm' ? 'size-6 rounded-item text-xs' : 'size-10 rounded-control text-sm',
        mark.tone,
        className,
      )}
    >
      {source === 'rss' ? <Rss className={size === 'sm' ? 'size-3.5' : 'size-5'} /> : mark.text}
    </span>
  );
}
