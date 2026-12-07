import { cn } from '@/shared/lib/cn';

/** Mark: a teal ring (the search loop) closed by a purple dot (the applied job). */
export function Logo({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground',
        className,
      )}
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0">
        <path
          d="M17.66 6.34A8 8 0 1 0 20 12"
          fill="none"
          stroke="var(--color-secondary)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.5" fill="var(--color-secondary)" />
        <circle cx="20" cy="5" r="2.5" fill="var(--color-primary)" />
      </svg>
      {name}
    </span>
  );
}
