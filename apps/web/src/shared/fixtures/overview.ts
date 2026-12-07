import {
  type ActivityPoint,
  type AgentStatus,
  type AutomationActivityItem,
  OVERVIEW_PERIOD_DAYS,
  type OverviewPeriod,
  type OverviewStats,
  type SourceShare,
  type VacancyDetails,
} from '@jobjam/shared';
import { fixtureId } from './vacancies';

const DAY = 86_400_000;
const HOUR = 3_600_000;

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

export const AGENT_STATUS: AgentStatus = { mode: 'assisted', enabled: true };

type ActivityTemplate = Pick<AutomationActivityItem, 'kind' | 'reason'> & {
  vacancyIndex: number;
  hoursAgo: number;
};

const AUTOMATION_TEMPLATES: readonly ActivityTemplate[] = [
  { kind: 'applied', reason: null, vacancyIndex: 0, hoursAgo: 2 },
  { kind: 'applied', reason: null, vacancyIndex: 2, hoursAgo: 4 },
  { kind: 'skipped', reason: 'below_threshold', vacancyIndex: 11, hoursAgo: 5 },
  { kind: 'applied', reason: null, vacancyIndex: 5, hoursAgo: 6 },
  { kind: 'failed', reason: 'source_error', vacancyIndex: 10, hoursAgo: 8 },
  { kind: 'skipped', reason: 'excluded_company', vacancyIndex: 18, hoursAgo: 11 },
  { kind: 'skipped', reason: 'apply_not_supported', vacancyIndex: 4, hoursAgo: 13 },
];

export function buildAutomationActivity(
  vacancies: readonly VacancyDetails[],
  now: number,
): AutomationActivityItem[] {
  return AUTOMATION_TEMPLATES.flatMap((template, index) => {
    const vacancy = vacancies[template.vacancyIndex];
    if (!vacancy) return [];
    return [
      {
        id: fixtureId('01938a20', index),
        kind: template.kind,
        vacancy: { id: vacancy.id, title: vacancy.title, companyName: vacancy.company.name },
        reason: template.reason,
        score: vacancy.match?.overallScore ?? null,
        at: new Date(now - template.hoursAgo * HOUR).toISOString(),
      },
    ];
  });
}
