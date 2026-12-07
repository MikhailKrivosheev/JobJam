import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { inputClasses } from './input';

export function Textarea({ className, rows = 4, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={rows}
      className={cn(inputClasses, 'min-h-20 resize-y py-2', className)}
      {...props}
    />
  );
}
