'use client';

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export function RadioCards({
  className,
  ...props
}: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root className={cn('grid gap-2', className)} {...props} />;
}

/** A selectable row with a title and a one-line explanation; arrow keys move between rows. */
export function RadioCard({
  title,
  description,
  icon,
  className,
  ...props
}: Omit<ComponentProps<typeof RadioGroupPrimitive.Item>, 'children' | 'title'> & {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <RadioGroupPrimitive.Item
      className={cn(
        'group focus-ring flex w-full items-start gap-3 rounded-control border border-border-subtle bg-transparent px-3.5 py-3 text-left transition-colors',
        'hover:bg-surface-hover/60 data-[state=checked]:border-primary/60 data-[state=checked]:bg-primary-soft',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-muted group-data-[state=checked]:border-primary"
      >
        <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-primary" />
      </span>
      {icon && (
        <span className="mt-px shrink-0 text-muted group-data-[state=checked]:text-primary-text [&_svg]:size-4">
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base font-medium text-foreground">{title}</span>
        {description && <span className="text-sm text-muted">{description}</span>}
      </span>
    </RadioGroupPrimitive.Item>
  );
}
