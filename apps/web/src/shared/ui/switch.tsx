'use client';

import { Switch as SwitchPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

const SIZES = {
  md: { root: 'h-5 w-9', thumb: 'size-4 data-[state=checked]:translate-x-[17px]' },
  // The larger toggles of the mockup's Auto Apply screen.
  lg: { root: 'h-6 w-11', thumb: 'size-5 data-[state=checked]:translate-x-[21px]' },
} as const;

export function Switch({
  className,
  size = 'md',
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root> & { size?: keyof typeof SIZES }) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer focus-ring inline-flex shrink-0 items-center rounded-full border border-transparent transition-colors',
        SIZES[size].root,
        'data-[state=checked]:bg-primary data-[state=unchecked]:bg-surface-hover data-[state=unchecked]:border-border',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block rounded-full bg-thumb shadow-sm transition-transform',
          'data-[state=unchecked]:translate-x-px',
          SIZES[size].thumb,
        )}
      />
    </SwitchPrimitive.Root>
  );
}
