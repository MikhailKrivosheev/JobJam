import { cn } from '@/shared/lib/cn';

const TONES = {
  neutral: 'bg-subtle',
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
} as const;

export type StatusTone = keyof typeof TONES;

/** Decorative: always pair it with a text label. */
export function StatusDot({
  tone = 'neutral',
  pulse = false,
  className,
}: {
  tone?: StatusTone;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn('relative inline-flex size-2 shrink-0', className)}>
      {pulse && (
        <span
          className={cn('absolute inset-0 animate-ping rounded-full opacity-60', TONES[tone])}
        />
      )}
      <span className={cn('relative inline-flex size-2 rounded-full', TONES[tone])} />
    </span>
  );
}
