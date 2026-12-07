'use client';

import { Tabs as TabsPrimitive } from 'radix-ui';
import { type ComponentProps, createContext, use } from 'react';
import { cn } from '@/shared/lib/cn';

type TabsVariant = 'underline' | 'segmented';

const VariantContext = createContext<TabsVariant>('underline');

export const Tabs = TabsPrimitive.Root;

export function TabsList({
  className,
  variant = 'underline',
  ...props
}: ComponentProps<typeof TabsPrimitive.List> & { variant?: TabsVariant }) {
  return (
    <VariantContext value={variant}>
      <TabsPrimitive.List
        className={cn(
          'flex max-w-full items-center overflow-x-auto',
          variant === 'underline'
            ? 'gap-1 border-b border-border-subtle'
            : 'w-fit gap-0.5 rounded-control border border-border bg-surface p-0.5',
          className,
        )}
        {...props}
      />
    </VariantContext>
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = use(VariantContext);
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'focus-ring inline-flex shrink-0 items-center gap-2 font-medium whitespace-nowrap text-muted transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0',
        variant === 'underline'
          ? '-mb-px h-10 border-b-2 border-transparent px-3 text-base data-[state=active]:border-primary'
          : 'h-7 rounded-item px-3 text-sm data-[state=active]:bg-surface-hover data-[state=active]:[&_svg]:text-primary-text',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('focus-ring rounded-card', className)} {...props} />;
}
