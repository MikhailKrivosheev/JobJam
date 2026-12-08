'use client';

import { Progress as ProgressPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

const TONES = { primary: 'bg-primary', success: 'bg-success', warning: 'bg-warning' } as const;

export function Progress({
  className,
  value,
  max = 100,
  tone = 'success',
  ...props
}: ComponentProps<typeof ProgressPrimitive.Root> & { tone?: keyof typeof TONES }) {
  const percent = value == null ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <ProgressPrimitive.Root
      value={value}
      max={max}
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-surface-hover',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn('h-full rounded-full transition-[width]', TONES[tone])}
        style={{ width: `${percent}%` }}
      />
    </ProgressPrimitive.Root>
  );
}
