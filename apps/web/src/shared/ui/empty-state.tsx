import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        className,
      )}
    >
      {Icon && (
        <span className="inline-flex size-11 items-center justify-center rounded-card border border-border-subtle bg-surface-raised text-muted">
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <div className="flex max-w-sm flex-col gap-1">
        <p className="text-lg font-medium text-foreground">{title}</p>
        {description && <p className="text-base text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
