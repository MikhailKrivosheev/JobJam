import type {
  AutomationActivityItem,
  AutomationLogItem,
  AutomationLogKind,
  AutomationLogPage,
  AutomationLogQuery,
  AutomationReason,
  AutomationSettings,
  AutomationStatus,
  VacancyDetails,
} from '@jobjam/shared';
import { fixtureId } from './vacancies';
import { InvalidCursorError } from './query-vacancies';

const HOUR = 3_600_000;

// Values of the mockup's Auto Apply screen.
export const AUTOMATION_SETTINGS: AutomationSettings = {
  enabled: true,
  mode: 'assisted',
  dailyLimit: 10,
  minScore: 75,
  minSalary: { amount: 3000, currency: 'USD' },
  locations: [],
  workFormats: ['remote'],
  employmentTypes: ['full_time', 'contract'],
  // Only sources whose planned capabilities include applying (Habr and Telegram are search-only).
  sources: ['hh'],
  automaticAuthorizedAt: null,
  excludedCompanies: [
    'Acme Outsourcing',
    'Body Shop Ltd',
    'CryptoMoon',
    'Gambling Tech',
    'Hire Fast Agency',
    'Legacy Systems Inc',
    'NoName Studio',
    'Offshore Devs',
    'QuickStaff',
    'StartupX (стажировки)',
    'Tender Corp',
    'Unpaid Trial LLC',
  ],
  excludedKeywords: ['crypto', 'gambling', 'unpaid'],
  searchProfileIds: [],
  applicationLanguage: 'auto',
  coverLetter: { tone: 'concise', customInstructions: '' },
};

interface LogTemplate {
  kind: AutomationLogKind;
  reason: AutomationReason | null;
  vacancyIndex: number;
  hoursAgo: number;
}

const LOG_TEMPLATES: readonly LogTemplate[] = [
  { kind: 'applied', reason: null, vacancyIndex: 0, hoursAgo: 2 },
  { kind: 'applied', reason: null, vacancyIndex: 2, hoursAgo: 4 },
  { kind: 'skipped', reason: 'below_threshold', vacancyIndex: 11, hoursAgo: 5 },
  { kind: 'applied', reason: null, vacancyIndex: 5, hoursAgo: 6 },
  { kind: 'assisted_pending', reason: null, vacancyIndex: 17, hoursAgo: 7 },
  { kind: 'failed', reason: 'source_error', vacancyIndex: 10, hoursAgo: 8 },
  { kind: 'skipped', reason: 'excluded_company', vacancyIndex: 18, hoursAgo: 11 },
  { kind: 'skipped', reason: 'apply_not_supported', vacancyIndex: 4, hoursAgo: 13 },
  { kind: 'assisted_pending', reason: null, vacancyIndex: 36, hoursAgo: 15 },
  { kind: 'skipped', reason: 'excluded_keyword', vacancyIndex: 26, hoursAgo: 19 },
  { kind: 'applied', reason: null, vacancyIndex: 7, hoursAgo: 26 },
  { kind: 'applied', reason: null, vacancyIndex: 8, hoursAgo: 30 },
  { kind: 'skipped', reason: 'already_applied', vacancyIndex: 0, hoursAgo: 31 },
  { kind: 'failed', reason: 'source_error', vacancyIndex: 23, hoursAgo: 34 },
  { kind: 'skipped', reason: 'below_threshold', vacancyIndex: 24, hoursAgo: 40 },
  { kind: 'applied', reason: null, vacancyIndex: 10, hoursAgo: 52 },
  { kind: 'skipped', reason: 'daily_limit', vacancyIndex: 15, hoursAgo: 53 },
  { kind: 'skipped', reason: 'daily_limit', vacancyIndex: 16, hoursAgo: 53.5 },
  { kind: 'applied', reason: null, vacancyIndex: 6, hoursAgo: 4 * 24 },
  { kind: 'failed', reason: 'apply_not_supported', vacancyIndex: 19, hoursAgo: 4 * 24 + 2 },
  { kind: 'skipped', reason: 'below_threshold', vacancyIndex: 34, hoursAgo: 5 * 24 },
  { kind: 'applied', reason: null, vacancyIndex: 32, hoursAgo: 6 * 24 },
];

export function buildAutomationLog(
  vacancies: readonly VacancyDetails[],
  now: number,
): AutomationLogItem[] {
  return LOG_TEMPLATES.flatMap((template, index) => {
    const vacancy = vacancies[template.vacancyIndex];
    const source = vacancy?.sources[0];
    if (!vacancy || !source) return [];
    return [
      {
        id: fixtureId('01938a20', index),
        kind: template.kind,
        source: source.key,
        vacancy: { id: vacancy.id, title: vacancy.title, companyName: vacancy.company.name },
        reason: template.reason,
        score: vacancy.match?.overallScore ?? null,
        at: new Date(now - template.hoursAgo * HOUR).toISOString(),
      },
    ];
  });
}

/** Newest first, optionally only some kinds; the cursor is an offset like in the vacancy feed. */
export function queryAutomationLog(
  log: readonly AutomationLogItem[],
  query: AutomationLogQuery,
): AutomationLogPage {
  const filtered = log
    .filter((item) => query.kinds.length === 0 || query.kinds.includes(item.kind))
    .toSorted((a, b) => b.at.localeCompare(a.at));
  let offset = 0;
  if (query.cursor !== undefined) {
    if (!/^\d{1,6}$/.test(query.cursor)) throw new InvalidCursorError(query.cursor);
    offset = Number(query.cursor);
  }
  const end = offset + query.limit;
  return {
    items: filtered.slice(offset, end),
    nextCursor: end < filtered.length ? String(end) : null,
    total: filtered.length,
  };
}

/** The Overview widget shows finished decisions only. */
export function toActivityItems(log: readonly AutomationLogItem[]): AutomationActivityItem[] {
  return log.flatMap((item) =>
    item.kind === 'assisted_pending'
      ? []
      : [
          {
            id: item.id,
            kind: item.kind,
            vacancy: item.vacancy,
            reason: item.reason,
            score: item.score,
            at: item.at,
          },
        ],
  );
}

export function automationStatus(
  settings: AutomationSettings,
  log: readonly AutomationLogItem[],
  now: number,
): AutomationStatus {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const lastRun = log
    .map((item) => item.at)
    .toSorted()
    .at(-1);
  return {
    enabled: settings.enabled,
    mode: settings.mode,
    appliedToday: log.filter((item) => item.kind === 'applied' && Date.parse(item.at) >= +today)
      .length,
    dailyLimit: settings.dailyLimit,
    lastRunAt: lastRun ?? null,
  };
}
