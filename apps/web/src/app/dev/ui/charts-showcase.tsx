'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts';
import { type ChartConfig, ChartContainer, ChartTooltipContent } from '@/shared/ui/chart';
import { ScoreRing } from '@/shared/ui/score-ring';

const AREA_DATA = [
  { day: 1, discovered: 20, applied: 3 },
  { day: 2, discovered: 43, applied: 6 },
  { day: 3, discovered: 40, applied: 7 },
  { day: 4, discovered: 52, applied: 6 },
  { day: 5, discovered: 108, applied: 18 },
  { day: 6, discovered: 56, applied: 7 },
  { day: 7, discovered: 37, applied: 5 },
];

const DONUT_DATA = [
  { key: 'a', count: 42, fill: 'var(--chart-1)' },
  { key: 'b', count: 24, fill: 'var(--chart-2)' },
  { key: 'c', count: 15, fill: 'var(--chart-3)' },
  { key: 'd', count: 12, fill: 'var(--chart-4)' },
  { key: 'e', count: 7, fill: 'var(--chart-5)' },
];

export function ChartsShowcase() {
  const t = useTranslations('overview.activity');
  const tAnalysis = useTranslations('vacancyDetails.analysis');
  const format = useFormatter();
  const config: ChartConfig = {
    discovered: { label: t('discovered'), color: 'var(--chart-1)' },
    applied: { label: t('applied'), color: 'var(--chart-2)' },
  };
  const percent = (value: number) => format.number(value / 100, { style: 'percent' });

  return (
    <div className="flex flex-col gap-6">
      <ChartContainer config={config} className="h-56 max-w-2xl">
        <AreaChart data={AREA_DATA} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis width={36} tickLine={false} axisLine={false} />
          <Tooltip
            content={(props) => (
              <ChartTooltipContent
                active={props.active}
                payload={props.payload}
                label={props.label}
                config={config}
              />
            )}
          />
          <Area
            dataKey="applied"
            type="monotone"
            stroke="var(--series-applied)"
            fill="var(--series-applied)"
            fillOpacity={0.12}
            isAnimationActive={false}
          />
          <Area
            dataKey="discovered"
            type="monotone"
            stroke="var(--series-discovered)"
            fill="var(--series-discovered)"
            fillOpacity={0.2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
      <div className="flex flex-wrap items-center gap-8">
        <ChartContainer config={{}} className="size-40" aria-hidden>
          <PieChart>
            <Pie
              data={DONUT_DATA}
              dataKey="count"
              nameKey="key"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={1.5}
              stroke="none"
              isAnimationActive={false}
            />
          </PieChart>
        </ChartContainer>
        {([92, 64, 41] as const).map((score, index) => (
          <ScoreRing
            key={score}
            value={score}
            text={percent(score)}
            label={tAnalysis('overallLabel', { score: percent(score) })}
            tone={(['success', 'warning', 'neutral'] as const)[index]}
          />
        ))}
      </div>
    </div>
  );
}
