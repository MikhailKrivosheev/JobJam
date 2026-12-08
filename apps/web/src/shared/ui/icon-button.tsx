'use client';

import { Button, type ButtonProps } from './button';
import { Tooltip } from './tooltip';

interface IconButtonProps extends Omit<ButtonProps, 'size' | 'asChild' | 'aria-label'> {
  /** Accessible name; also shown as a tooltip. */
  label: string;
  size?: 'sm' | 'md';
  tooltip?: boolean;
}

export function IconButton({
  label,
  size = 'md',
  variant = 'ghost',
  tooltip = true,
  ...props
}: IconButtonProps) {
  const button = (
    <Button
      aria-label={label}
      size={size === 'sm' ? 'icon-sm' : 'icon'}
      variant={variant}
      {...props}
    />
  );
  return tooltip ? <Tooltip content={label}>{button}</Tooltip> : button;
}
