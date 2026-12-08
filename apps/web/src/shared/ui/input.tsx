import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const inputClasses = cn(
  // 16px below `sm`: iOS Safari zooms the page into any field with a smaller font.
  'w-full min-w-0 rounded-control border border-input bg-surface px-3 text-lg text-foreground transition-colors sm:text-base',
  'placeholder:text-subtle hover:border-surface-hover focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
  'disabled:cursor-not-allowed disabled:opacity-50',
  'aria-invalid:border-danger aria-invalid:focus-visible:border-danger aria-invalid:focus-visible:ring-danger',
);

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} className={cn(inputClasses, 'h-9', className)} {...props} />;
}
