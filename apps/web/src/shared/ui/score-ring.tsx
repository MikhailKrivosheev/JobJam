import { cn } from '@/shared/lib/cn';

const TONE_TEXT = {
  success: 'text-success',
  warning: 'text-warning',
  neutral: 'text-subtle',
} as const;

const STROKE = 8;

// Plain SVG on purpose: a single ring must not pull the charting library into a page.
export function ScoreRing({
  value,
  label,
  text,
  tone = 'success',
  size = 96,
  className,
}: {
  /** 0..100. */
  value: number;
  /** Accessible name, e.g. "Overall match 92%". */
  label: string;
  /** Already formatted text in the middle. */
  text: string;
  tone?: keyof typeof TONE_TEXT;
  size?: number;
  className?: string;
}) {
  const filled = Math.max(0, Math.min(100, value));
  const radius = 50 - STROKE / 2;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative shrink-0', className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-surface-hover"
        />
        {filled > 0 && (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${String(filled)} 100`}
            className={cn('stroke-current', TONE_TEXT[tone])}
          />
        )}
      </svg>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-xl font-semibold tabular-nums"
      >
        {text}
      </span>
    </div>
  );
}
