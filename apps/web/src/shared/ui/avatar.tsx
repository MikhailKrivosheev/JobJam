import { cn } from '@/shared/lib/cn';
import { getInitials } from '@/shared/lib/initials';

const SIZES = { sm: 'size-7 text-xs', md: 'size-8 text-sm', lg: 'size-10 text-base' } as const;

/** Initials only: the API has no user photos yet. */
export function Avatar({
  name,
  email,
  size = 'md',
  className,
}: {
  name: string | null | undefined;
  email?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised font-medium text-foreground select-none',
        SIZES[size],
        className,
      )}
    >
      {getInitials(name, email)}
    </span>
  );
}
