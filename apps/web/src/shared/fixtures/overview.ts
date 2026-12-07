import {
  type ActivityPoint,
  OVERVIEW_PERIOD_DAYS,
  type OverviewPeriod,
  type OverviewStats,
  type SourceShare,
} from '@jobjam/shared';

const DAY = 86_400_000;

export const OVERVIEW_STATS: OverviewStats = {
  periodDays: 7,
  found: { value: 1248, deltaPct: 18 },
  relevant: { value: 412, deltaPct: 12 },
  applied: { value: 128, deltaPct: 8 },
  interviews: { value: 12, deltaPct: 5 },
  awaitingResponse: { value: 37, deltaPct: 6 },
  offers: { value: 2, deltaPct: 100 },
  rejections: { value: 21, deltaPct: -9 },
  conversionRate: { value: 0.094, deltaPct: 4 },
};

// Shape of the mockup's week: a quiet start, a spike on day 5, then a calm tail.
const WEEK_SHAPE = [20, 43, 40, 52, 108, 56, 37] as const;

function isoDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function buildActivity(period: OverviewPeriod, now: number): ActivityPoint[] {
  const days = OVERVIEW_PERIOD_DAYS[period];
  return Array.from({ length: days }, (_, i) => {
    const daysAgo = days - 1 - i;
    const discovered =
      period === '7d'
        ? (WEEK_SHAPE[i] ?? 30)
        : Math.round(45 + 25 * Math.sin(i / 3) + 15 * Math.cos(i / 7) + ((i * 17) % 13));
    return {
      date: isoDate(now - daysAgo * DAY),
      discovered,
      applied: Math.round(discovered * (0.12 + ((i * 7) % 5) / 50)),
    };
  });
}

export const SOURCE_SHARES: SourceShare[] = [
  { source: 'hh', count: 524 },
  { source: 'habr', count: 300 },
  { source: 'telegram', count: 187 },
  { source: 'greenhouse', count: 150 },
  { source: 'lever', count: 52 },
  { source: 'ashby', count: 35 },
];
