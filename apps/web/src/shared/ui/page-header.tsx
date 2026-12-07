import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export function PageHeader({
  title,
  subtitle,
  actions,
  className,
  actionsClassName,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
  actionsClassName?: string;
}) {
  return (
    <header className={cn('flex flex-wrap items-start justify-between gap-x-6 gap-y-3', className)}>
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        {subtitle && <p className="mt-1 text-md text-muted">{subtitle}</p>}
      </div>
      {actions && (
        <div className={cn('flex flex-wrap items-center gap-2', actionsClassName)}>{actions}</div>
      )}
    </header>
  );
}
