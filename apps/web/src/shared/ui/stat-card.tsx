import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  /** Already formatted, e.g. "+18%". */
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  /** Text after the delta, e.g. "vs last 7 days". */
  hint?: string;
  className?: string;
}

const DELTA_TONES = {
  positive: 'text-success',
  negative: 'text-danger',
  neutral: 'text-muted',
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  delta,
  deltaTone = 'positive',
  hint,
  className,
}: StatCardProps) {
  return (
    <section
      className={cn(
        'flex min-w-0 flex-col gap-2 rounded-card border border-border-subtle bg-surface p-4',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate text-sm text-muted">{label}</h3>
        {Icon && (
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-control bg-surface-raised text-muted">
            <Icon aria-hidden className="size-4" />
          </span>
        )}
      </div>
      <p className="-mt-1 truncate text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {(delta ?? hint) && (
        <p className="truncate text-xs text-muted">
          {delta && <span className={cn('font-medium', DELTA_TONES[deltaTone])}>{delta}</span>}
          {delta && hint && ' '}
          {hint}
        </p>
      )}
    </section>
  );
}
