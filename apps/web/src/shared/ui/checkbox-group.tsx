'use client';

import { useId } from 'react';
import { cn } from '@/shared/lib/cn';
import { toggleItem } from '@/shared/lib/list-items';
import { Checkbox } from './checkbox';
import { Label } from './label';

export function CheckboxGroup<T extends string>({
  legend,
  options,
  selected,
  label,
  onChange,
  className,
  legendClassName,
}: {
  legend: string;
  options: readonly T[];
  selected: readonly T[];
  label: (value: T) => string;
  onChange: (next: T[]) => void;
  className?: string;
  legendClassName?: string;
}) {
  const id = useId();
  return (
    <fieldset className={cn('flex flex-col gap-2.5', className)}>
      <legend className={cn('mb-2.5 text-sm font-medium', legendClassName)}>{legend}</legend>
      {options.map((value) => (
        <div key={value} className="flex items-center gap-2.5">
          <Checkbox
            id={`${id}-${value}`}
            checked={selected.includes(value)}
            onCheckedChange={() => {
              onChange(toggleItem(selected, value));
            }}
          />
          <Label htmlFor={`${id}-${value}`} className="font-normal text-foreground/90">
            {label(value)}
          </Label>
        </div>
      ))}
    </fieldset>
  );
}
