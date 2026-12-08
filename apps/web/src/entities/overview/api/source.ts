import type {
  ActivityPoint,
  AgentStatus,
  AutomationActivityItem,
  OverviewPeriod,
  OverviewStats,
  SourceShare,
} from '@jobjam/shared';

export interface OverviewDataSource {
  stats(): Promise<OverviewStats>;
  activity(period: OverviewPeriod): Promise<ActivityPoint[]>;
  sources(): Promise<SourceShare[]>;
  agent(): Promise<AgentStatus>;
  automation(limit: number): Promise<AutomationActivityItem[]>;
}

const zero = { value: 0, deltaPct: null };

// Production until the stats and automation APIs exist (Phases 3–6).
const emptySource: OverviewDataSource = {
  stats: () =>
    Promise.resolve({
      periodDays: 7,
      found: zero,
      relevant: zero,
      applied: zero,
      awaitingResponse: zero,
      interviews: zero,
      offers: zero,
      rejections: zero,
      conversionRate: zero,
    }),
  activity: () => Promise.resolve([]),
  sources: () => Promise.resolve([]),
  agent: () => Promise.resolve({ mode: 'manual', enabled: false }),
  automation: () => Promise.resolve([]),
};

let source: Promise<OverviewDataSource> | undefined;

export function getOverviewSource(): Promise<OverviewDataSource> {
  // NODE_ENV is inlined at build time, so production bundles drop the fixtures chunk.
  source ??=
    process.env.NODE_ENV === 'production'
      ? Promise.resolve(emptySource)
      : import('@/shared/fixtures/sources').then((m) => m.fixtureOverviewSource);
  return source;
}
