import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { Input } from './input';

/** `aria-label` is required: a search field usually has no visible label. */
export function SearchInput({
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { 'aria-label': string }) {
  return (
    <div className={cn('relative w-full', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
      />
      <Input type="search" className="pl-9 [&::-webkit-search-cancel-button]:hidden" {...props} />
    </div>
  );
}
