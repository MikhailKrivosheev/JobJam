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
        'flex min-w-0 flex-col gap-2.5 rounded-card border border-border-subtle bg-surface p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        {/* Half a phone screen is too narrow for a long label next to the icon: drop the icon. */}
        <p className="line-clamp-2 min-w-0 text-base break-words text-muted">{label}</p>
        {Icon && (
          <span className="inline-flex size-8 shrink-0 max-sm:hidden items-center justify-center rounded-control bg-surface-raised text-muted">
            <Icon aria-hidden className="size-4" />
          </span>
        )}
      </div>
      <p className="-mt-1 truncate text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
      {(delta ?? hint) && (
        <p className="line-clamp-2 text-base text-muted">
          {delta && <span className={cn('font-medium', DELTA_TONES[deltaTone])}>{delta}</span>}
          {delta && hint && ' '}
          {/* Next to a delta the comparison text is too long for half a phone screen. */}
          {hint && <span className={cn(delta && 'max-sm:sr-only')}>{hint}</span>}
        </p>
      )}
    </section>
  );
}

export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex flex-col gap-3 rounded-card border border-border-subtle bg-surface p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="h-4 w-20 animate-pulse rounded-control bg-surface-raised" />
        <span className="size-8 animate-pulse rounded-control bg-surface-raised" />
      </div>
      <span className="h-10 w-24 animate-pulse rounded-control bg-surface-raised" />
      <span className="h-3 w-32 animate-pulse rounded-control bg-surface-raised" />
    </div>
  );
}
