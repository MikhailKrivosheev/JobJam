'use client';

import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { ResponsiveContainer, type TooltipContentProps } from 'recharts';
import { cn } from '@/shared/lib/cn';

/** Series key → label and a token color (e.g. `var(--chart-1)`); exposed as `var(--series-<key>)`. */
export type ChartConfig = Record<string, { label: string; color: string }>;

// shadcn/ui chart wrapper, trimmed: theming through tokens instead of an injected <style>.
export function ChartContainer({
  config,
  className,
  style,
  children,
  ...props
}: Omit<ComponentProps<'div'>, 'children'> & { config: ChartConfig; children: ReactElement }) {
  const seriesColors: Record<string, string> = {};
  for (const [key, { color }] of Object.entries(config)) seriesColors[`--series-${key}`] = color;
  return (
    <div
      data-slot="chart"
      style={{ ...seriesColors, ...style }}
      className={cn(
        'relative w-full text-xs',
        '[&_.recharts-cartesian-axis-tick_text]:fill-subtle [&_.recharts-cartesian-grid_line]:stroke-border-subtle',
        '[&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-sector]:outline-none [&_.recharts-surface]:outline-none',
        className,
      )}
      {...props}
    >
      <ResponsiveContainer initialDimension={{ width: 320, height: 200 }}>
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  config,
  labelFormatter,
  valueFormatter,
}: Pick<TooltipContentProps<number, string>, 'active' | 'payload' | 'label'> & {
  config: ChartConfig;
  labelFormatter?: (label: string | number) => ReactNode;
  valueFormatter?: (value: number) => ReactNode;
}) {
  if (!active || payload.length === 0) return null;
  return (
    <div className="min-w-36 rounded-item border border-border bg-surface-raised px-2.5 py-2 text-xs shadow-overlay">
      {label !== undefined && (
        <p className="mb-1.5 font-medium text-foreground">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      )}
      <ul className="flex flex-col gap-1">
        {payload.map((entry) => {
          const key = typeof entry.dataKey === 'string' ? entry.dataKey : String(entry.name);
          const value = typeof entry.value === 'number' ? entry.value : Number(entry.value);
          return (
            <li key={key} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: `var(--series-${key})` }}
              />
              <span className="text-muted">{config[key]?.label ?? key}</span>
              <span className="ml-auto pl-3 font-medium text-foreground tabular-nums">
                {valueFormatter ? valueFormatter(value) : value}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
