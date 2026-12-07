import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const buttonVariants = cva(
  [
    'focus-ring inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors select-none',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        secondary: 'bg-surface-raised text-foreground hover:bg-surface-hover',
        outline:
          'border border-border bg-transparent text-foreground hover:border-surface-hover hover:bg-surface-hover',
        ghost: 'bg-transparent text-muted hover:bg-surface-hover hover:text-foreground',
        destructive: 'bg-danger-solid text-on-danger hover:bg-danger-solid-hover',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-9 px-4 text-base',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

/**
 * A busy or `aria-disabled` button stays focusable but ignores activation: the native `disabled`
 * would move keyboard focus to <body> the moment a pressed button starts loading.
 */
export function isInactive(loading: boolean, ariaDisabled: ButtonProps['aria-disabled']): boolean {
  return loading || ariaDisabled === true || ariaDisabled === 'true';
}

export function Button({
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  onClick,
  'aria-disabled': ariaDisabled,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <Slot.Root className={classes} onClick={onClick} aria-disabled={ariaDisabled} {...props}>
        {children}
      </Slot.Root>
    );
  }
  const inactive = isInactive(loading, ariaDisabled);
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={inactive || undefined}
      aria-busy={loading || undefined}
      className={classes}
      onClick={(event) => {
        // Also stops the implicit form submission that Enter in a field triggers through this click.
        if (inactive) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      {...props}
    >
      {loading && <LoaderCircle aria-hidden className="animate-spin" />}
      {children}
    </button>
  );
}
