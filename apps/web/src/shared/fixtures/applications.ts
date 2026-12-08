import {
  type ApplicationDetails,
  type ApplicationHistoryEntry,
  type ApplicationList,
  type ApplicationListItem,
  type ApplicationListQuery,
  type ApplicationNextAction,
  type ApplicationStatus,
  type ApplicationVacancyRef,
  type AutomationMode,
  type CoverLetterOrigin,
  type StatusChangeSource,
  type VacancyDetails,
} from '@jobjam/shared';
import { fixtureId } from './vacancies';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

interface ApplicationTemplate {
  vacancyIndex: number;
  status: ApplicationStatus;
  /** When the current status was set. */
  hoursAgo: number;
  mode: AutomationMode;
  /** Interview slot or offer deadline, in hours from now. */
  dueInHours?: number;
  notes?: readonly string[];
}

// Spread over every column; the first rows follow the mockup's board.
const TEMPLATES: readonly ApplicationTemplate[] = [
  { vacancyIndex: 0, status: 'applied', hoursAgo: 2, mode: 'assisted' },
  { vacancyIndex: 2, status: 'applied', hoursAgo: 4, mode: 'assisted' },
  { vacancyIndex: 4, status: 'applied', hoursAgo: 5, mode: 'automatic' },
  { vacancyIndex: 5, status: 'applied', hoursAgo: 6, mode: 'assisted' },
  { vacancyIndex: 30, status: 'applied', hoursAgo: 26, mode: 'manual' },
  { vacancyIndex: 7, status: 'viewed', hoursAgo: 24, mode: 'assisted' },
  { vacancyIndex: 8, status: 'viewed', hoursAgo: 28, mode: 'assisted' },
  { vacancyIndex: 9, status: 'viewed', hoursAgo: 48, mode: 'manual' },
  { vacancyIndex: 10, status: 'viewed', hoursAgo: 52, mode: 'automatic' },
  { vacancyIndex: 39, status: 'viewed', hoursAgo: 75, mode: 'manual' },
  {
    vacancyIndex: 14,
    status: 'responded',
    hoursAgo: 20,
    mode: 'manual',
    notes: ['Рекрутер просит прислать удобные слоты на следующую неделю.'],
  },
  { vacancyIndex: 33, status: 'responded', hoursAgo: 44, mode: 'assisted' },
  {
    vacancyIndex: 6,
    status: 'interview',
    hoursAgo: 30,
    mode: 'assisted',
    dueInHours: 4 * 24 + 3,
    notes: ['Technical interview with the platform team. Prepare a short demo of a past project.'],
  },
  { vacancyIndex: 29, status: 'interview', hoursAgo: 50, mode: 'manual', dueInHours: 5 * 24 + 6 },
  { vacancyIndex: 32, status: 'interview', hoursAgo: 70, mode: 'assisted', dueInHours: 6 * 24 },
  {
    vacancyIndex: 38,
    status: 'offer',
    hoursAgo: 72,
    mode: 'manual',
    dueInHours: 3 * 24,
    notes: ['Offer valid for a week. Ask about the equity refresh policy.', 'Compare with VK.'],
  },
  { vacancyIndex: 21, status: 'offer', hoursAgo: 120, mode: 'assisted', dueInHours: 2 * 24 },
  { vacancyIndex: 11, status: 'rejected', hoursAgo: 60, mode: 'automatic' },
  { vacancyIndex: 20, status: 'rejected', hoursAgo: 100, mode: 'manual' },
  { vacancyIndex: 31, status: 'rejected', hoursAgo: 150, mode: 'assisted' },
  {
    vacancyIndex: 25,
    status: 'withdrawn',
    hoursAgo: 90,
    mode: 'manual',
    notes: ['Отозвал: релокация обязательна.'],
  },
  { vacancyIndex: 17, status: 'ready_to_apply', hoursAgo: 8, mode: 'assisted' },
  { vacancyIndex: 36, status: 'ready_to_apply', hoursAgo: 30, mode: 'manual' },
  { vacancyIndex: 1, status: 'saved', hoursAgo: 12, mode: 'manual' },
  { vacancyIndex: 13, status: 'saved', hoursAgo: 40, mode: 'manual' },
  { vacancyIndex: 12, status: 'discovered', hoursAgo: 3, mode: 'manual' },
  { vacancyIndex: 22, status: 'discovered', hoursAgo: 9, mode: 'manual' },
];

const APPLIED_PATH = ['discovered', 'applied'] as const;

/** The road each status took, oldest first; the last step is the current status. */
const PATHS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  discovered: ['discovered'],
  saved: ['discovered', 'saved'],
  ready_to_apply: ['discovered', 'saved', 'ready_to_apply'],
  applied: APPLIED_PATH,
  viewed: [...APPLIED_PATH, 'viewed'],
  responded: [...APPLIED_PATH, 'viewed', 'responded'],
  interview: [...APPLIED_PATH, 'viewed', 'responded', 'interview'],
  offer: [...APPLIED_PATH, 'viewed', 'responded', 'interview', 'offer'],
  rejected: [...APPLIED_PATH, 'viewed', 'rejected'],
  withdrawn: ['discovered', 'saved', 'applied', 'withdrawn'],
};

function stepSource(
  step: ApplicationStatus,
  mode: AutomationMode,
  vacancy: VacancyDetails,
): StatusChangeSource {
  if (step === 'discovered') return 'system';
  if (step === 'applied') return mode === 'manual' ? 'manual' : 'system';
  // Only sources with status sync could confirm these; the rest are the user's own entries.
  if ((step === 'viewed' || step === 'rejected') && vacancy.sources[0]?.key === 'hh') {
    return 'verified';
  }
  return 'manual';
}

function nextActionFor(
  status: ApplicationStatus,
  now: number,
  changedAt: number,
  dueInHours: number | undefined,
): ApplicationNextAction | null {
  const due = (time: number) => new Date(time).toISOString();
  switch (status) {
    case 'discovered':
    case 'saved':
    case 'ready_to_apply':
      return { type: 'apply', dueAt: null };
    case 'applied':
      return { type: 'follow_up', dueAt: due(changedAt + 7 * DAY) };
    case 'viewed':
      return { type: 'follow_up', dueAt: due(changedAt + 5 * DAY) };
    case 'responded':
      return { type: 'reply', dueAt: due(changedAt + DAY) };
    case 'interview':
      return { type: 'interview', dueAt: dueInHours ? due(now + dueInHours * HOUR) : null };
    case 'offer':
      return { type: 'offer_decision', dueAt: dueInHours ? due(now + dueInHours * HOUR) : null };
    case 'rejected':
    case 'withdrawn':
      return null;
  }
}

function letterOrigin(mode: AutomationMode, index: number): CoverLetterOrigin | null {
  if (mode === 'automatic') return 'ai_generated';
  if (mode === 'assisted') return index % 2 === 0 ? 'ai_edited_by_user' : 'ai_generated';
  // Some letters sent by hand were written by the user; others went without a letter.
  return index % 3 === 0 ? 'user_written' : null;
}

function coverLetter(
  vacancy: VacancyDetails,
  appliedAt: number,
  lang: 'ru' | 'en',
  origin: CoverLetterOrigin,
) {
  const text =
    lang === 'ru'
      ? `Здравствуйте!\n\nМеня заинтересовала вакансия «${vacancy.title}» в ${vacancy.company.name}. Последние пять лет я разрабатываю интерфейсы на React и TypeScript: от дизайн-систем до сложных форм и дашбордов.\n\nБуду рад рассказать подробнее о своём опыте на созвоне.\n\nС уважением,\nJobJam User`
      : `Hello,\n\nI am excited to apply for the ${vacancy.title} role at ${vacancy.company.name}. For the past five years I have been building React and TypeScript interfaces, from design systems to complex forms and dashboards.\n\nI would be glad to tell you more about my experience on a call.\n\nBest regards,\nJobJam User`;
  return { text, language: lang, origin, createdAt: new Date(appliedAt - HOUR).toISOString() };
}

function vacancyRef(vacancy: VacancyDetails): ApplicationVacancyRef {
  const source = vacancy.sources[0];
  if (!source) throw new Error(`Vacancy ${vacancy.id} has no source`);
  return {
    id: vacancy.id,
    title: vacancy.title,
    company: { name: vacancy.company.name, logoUrl: vacancy.company.logoUrl },
    salary: vacancy.salary,
    location: vacancy.location,
    workFormat: vacancy.workFormat,
    source: source.key,
    url: source.url,
  };
}

function buildOne(
  template: ApplicationTemplate,
  index: number,
  vacancy: VacancyDetails,
  now: number,
): ApplicationDetails {
  const changedAt = now - template.hoursAgo * HOUR;
  const steps = PATHS[template.status];
  // Earlier steps are spaced a day apart before the current one.
  const stepTime = (stepIndex: number) => changedAt - (steps.length - 1 - stepIndex) * DAY;
  const history: ApplicationHistoryEntry[] = steps.map((step, stepIndex) => ({
    id: fixtureId(`0193${String(9100 + index)}`, stepIndex),
    from: stepIndex === 0 ? null : (steps[stepIndex - 1] ?? null),
    status: step,
    source: stepSource(step, template.mode, vacancy),
    at: new Date(stepTime(stepIndex)).toISOString(),
    note: null,
  }));
  const appliedIndex = steps.indexOf('applied');
  const appliedAt = appliedIndex >= 0 ? stepTime(appliedIndex) : null;
  const lang = /[а-яё]/i.test(vacancy.title) ? 'ru' : 'en';
  const last = history.at(-1);
  const origin = letterOrigin(template.mode, index);
  const notes = (template.notes ?? []).map((text, noteIndex) => ({
    id: fixtureId(`0193${String(9500 + index)}`, noteIndex),
    text,
    at: new Date(changedAt + (noteIndex + 1) * HOUR).toISOString(),
  }));
  return {
    id: fixtureId('01938a40', index),
    vacancy: vacancyRef(vacancy),
    status: template.status,
    statusSource: last?.source ?? 'manual',
    statusChangedAt: new Date(changedAt).toISOString(),
    appliedAt: appliedAt === null ? null : new Date(appliedAt).toISOString(),
    matchScore: vacancy.match?.overallScore ?? null,
    lastActivityAt: notes.at(-1)?.at ?? new Date(changedAt).toISOString(),
    nextAction: nextActionFor(template.status, now, changedAt, template.dueInHours),
    // Nobody has sent the not-yet-applied ones.
    mode: appliedAt === null ? null : template.mode,
    submissionState: appliedAt === null ? null : 'submitted',
    history,
    notes: notes.toReversed(),
    coverLetter:
      appliedAt !== null && origin ? coverLetter(vacancy, appliedAt, lang, origin) : null,
  };
}

/** "Save" on a vacancy that has no application yet: a new card in the board's "Saved" column. */
export function newSavedApplication(
  vacancy: VacancyDetails,
  { at, id, entryId }: { at: string; id: string; entryId: string },
): ApplicationDetails {
  return {
    id,
    vacancy: vacancyRef(vacancy),
    status: 'saved',
    statusSource: 'manual',
    statusChangedAt: at,
    appliedAt: null,
    matchScore: vacancy.match?.overallScore ?? null,
    lastActivityAt: at,
    nextAction: { type: 'apply', dueAt: null },
    mode: null,
    submissionState: null,
    history: [{ id: entryId, from: null, status: 'saved', source: 'manual', at, note: null }],
    notes: [],
    coverLetter: null,
  };
}

/** Built once per page load from the vacancy fixtures, relative to that moment. */
export function buildApplicationFixtures(
  vacancies: readonly VacancyDetails[],
  now: number,
): ApplicationDetails[] {
  return TEMPLATES.flatMap((template, index) => {
    const vacancy = vacancies[template.vacancyIndex];
    return vacancy ? [buildOne(template, index, vacancy, now)] : [];
  });
}

export function toApplicationListItem(details: ApplicationDetails): ApplicationListItem {
  return {
    id: details.id,
    vacancy: details.vacancy,
    status: details.status,
    statusSource: details.statusSource,
    statusChangedAt: details.statusChangedAt,
    appliedAt: details.appliedAt,
    matchScore: details.matchScore,
    lastActivityAt: details.lastActivityAt,
    nextAction: details.nextAction,
  };
}

/** Search by position or company and filter by source; newest activity first. */
export function queryApplications(
  items: readonly ApplicationListItem[],
  query: ApplicationListQuery,
): ApplicationList {
  const needle = query.q?.trim().toLocaleLowerCase();
  const filtered = items.filter((item) => {
    if (query.sources.length > 0 && !query.sources.includes(item.vacancy.source)) return false;
    if (!needle) return true;
    return (
      item.vacancy.title.toLocaleLowerCase().includes(needle) ||
      item.vacancy.company.name.toLocaleLowerCase().includes(needle)
    );
  });
  return {
    items: filtered.toSorted(
      (a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt) || a.id.localeCompare(b.id),
    ),
  };
}
