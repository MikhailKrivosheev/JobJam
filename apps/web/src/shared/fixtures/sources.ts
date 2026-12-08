import {
  type ActivityPoint,
  activityPointSchema,
  type AgentStatus,
  agentStatusSchema,
  type ApplicationDetails,
  applicationDetailsSchema,
  type ApplicationList,
  type ApplicationListQuery,
  applicationListSchema,
  type ApplicationNoteInput,
  type ApplicationStatusRevert,
  type ApplicationStatusUpdate,
  applyApplicationStatusChange,
  applyVacancyUserStateUpdate,
  type AutomationActivityItem,
  automationActivityItemSchema,
  type AutomationLogPage,
  automationLogPageSchema,
  type AutomationLogQuery,
  type AutomationSettings,
  automationSettingsSchema,
  type AutomationSettingsUpdate,
  type AutomationStatus,
  automationStatusSchema,
  isApplicationInProgress,
  needsAuthorization,
  type OverviewPeriod,
  type OverviewStats,
  overviewStatsSchema,
  revertApplicationStatusChange,
  SameStatusError,
  savedFromApplication,
  type SearchProfile,
  type SearchProfileInput,
  searchProfileSchema,
  type SearchProfileUpdate,
  type SourceShare,
  sourceShareSchema,
  StaleRevertError,
  type VacancyDetails,
  vacancyDetailsSchema,
  type VacancyListQuery,
  type VacancyPage,
  vacancyPageSchema,
  type VacancyUserState,
  type VacancyUserStateUpdate,
} from '@jobjam/shared';
import { ApiError } from '@/shared/api/api-error';
import {
  buildApplicationFixtures,
  newSavedApplication,
  queryApplications,
  toApplicationListItem,
} from './applications';
import {
  AUTOMATION_SETTINGS,
  automationStatus,
  buildAutomationLog,
  queryAutomationLog,
  toActivityItems,
} from './automation';
import { buildActivity, OVERVIEW_STATS, SOURCE_SHARES } from './overview';
import { InvalidCursorError, queryVacancies } from './query-vacancies';
import { buildSearchProfiles } from './search-profiles';
import { buildVacancyFixtures, toListItem } from './vacancies';

// Dev-only data. Loaded through a dynamic import that production builds drop entirely.

const loadedAt = Date.now();
// In memory: changes survive client-side navigation and reset on reload (product decision Q2).
const vacancyList = buildVacancyFixtures(loadedAt);
const applications = new Map(buildApplicationFixtures(vacancyList, loadedAt).map((a) => [a.id, a]));
// Stored without the application's part; `withApplication` adds it on every read.
const vacancies = new Map(vacancyList.map((vacancy) => [vacancy.id, vacancy]));
// Each status change's "before", for its undo (Phase 5: kept by the server).
const beforeStatusChange = new Map<string, ApplicationDetails>();
// The card before the latest save / unsave of a vacancy, so its undo brings back the very same card.
const beforeSaveToggle = new Map<string, ApplicationDetails | null>();
const automationLog = buildAutomationLog(vacancyList, loadedAt);
let automationSettings: AutomationSettings = AUTOMATION_SETTINGS;
const searchProfiles = new Map(buildSearchProfiles(loadedAt).map((p) => [p.id, p]));

/** `crypto.randomUUID` exists only in secure contexts; a dev server opened by LAN IP is not one. */
function fixtureUuid(): string {
  if (globalThis.isSecureContext) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function latency<T>(produce: () => T): Promise<T> {
  const ms = 300 + Math.round(Math.random() * 300);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(produce());
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    }, ms);
  });
}

function badCursor(error: unknown): never {
  if (error instanceof InvalidCursorError) {
    throw new ApiError(400, 'BAD_REQUEST', [], undefined, { cause: error });
  }
  throw error;
}

function findVacancy(id: string): VacancyDetails {
  const vacancy = vacancies.get(id);
  if (!vacancy) throw new ApiError(404, 'NOT_FOUND');
  return vacancy;
}

function applicationOf(vacancyId: string): ApplicationDetails | null {
  return [...applications.values()].find((a) => a.vacancy.id === vacancyId) ?? null;
}

/** One source of truth: "saved" and the badge come from the vacancy's application. */
function withApplication(vacancy: VacancyDetails): VacancyDetails {
  const status = applicationOf(vacancy.id)?.status ?? null;
  return {
    ...vacancy,
    applicationStatus: status,
    userState: { ...vacancy.userState, saved: savedFromApplication(status) },
  };
}

/** Save adds the card to the board's "Saved" column, unsave takes it off while it is still there. */
function setSaved(vacancy: VacancyDetails, saved: boolean) {
  const current = applicationOf(vacancy.id);
  const status = current?.status ?? null;
  if (isApplicationInProgress(status) || savedFromApplication(status) === saved) return;
  const previous = beforeSaveToggle.get(vacancy.id);
  beforeSaveToggle.set(vacancy.id, current);
  let next: ApplicationDetails | null;
  if (previous !== undefined && savedFromApplication(previous?.status ?? null) === saved) {
    next = previous;
  } else if (!saved) {
    next = null;
  } else {
    const at = new Date().toISOString();
    next = current
      ? applyApplicationStatusChange(current, { status: 'saved' }, { at, entryId: fixtureUuid() })
      : newSavedApplication(vacancy, { at, id: fixtureUuid(), entryId: fixtureUuid() });
  }
  if (current) applications.delete(current.id);
  if (next) applications.set(next.id, next);
}

/** A save toggle's undo is only meaningful right after it; any other change of the card ends it. */
function forgetSaveToggle(application: ApplicationDetails) {
  beforeSaveToggle.delete(application.vacancy.id);
}

function findApplication(id: string): ApplicationDetails {
  const application = applications.get(id);
  if (!application) throw new ApiError(404, 'NOT_FOUND');
  return application;
}

function findSearchProfile(id: string): SearchProfile {
  const profile = searchProfiles.get(id);
  if (!profile) throw new ApiError(404, 'NOT_FOUND');
  return profile;
}

export const fixtureVacancySource = {
  list(query: VacancyListQuery): Promise<VacancyPage> {
    return latency(() => {
      try {
        const items = [...vacancies.values()].map((v) => toListItem(withApplication(v)));
        return vacancyPageSchema.parse(queryVacancies(items, query));
      } catch (error) {
        return badCursor(error);
      }
    });
  },

  get(id: string): Promise<VacancyDetails> {
    return latency(() => vacancyDetailsSchema.parse(withApplication(findVacancy(id))));
  },

  updateUserState(id: string, update: VacancyUserStateUpdate): Promise<VacancyUserState> {
    return latency(() => {
      const vacancy = withApplication(findVacancy(id));
      const userState = applyVacancyUserStateUpdate(vacancy.userState, update);
      if (userState.saved !== vacancy.userState.saved) setSaved(vacancy, userState.saved);
      vacancies.set(id, { ...vacancy, userState });
      return withApplication(findVacancy(id)).userState;
    });
  },
};

export const fixtureOverviewSource = {
  stats(): Promise<OverviewStats> {
    return latency(() => overviewStatsSchema.parse(OVERVIEW_STATS));
  },
  activity(period: OverviewPeriod): Promise<ActivityPoint[]> {
    return latency(() => activityPointSchema.array().parse(buildActivity(period, Date.now())));
  },
  sources(): Promise<SourceShare[]> {
    return latency(() => sourceShareSchema.array().parse(SOURCE_SHARES));
  },
  agent(): Promise<AgentStatus> {
    return latency(() =>
      agentStatusSchema.parse({
        mode: automationSettings.mode,
        enabled: automationSettings.enabled,
      }),
    );
  },
  automation(limit: number): Promise<AutomationActivityItem[]> {
    return latency(() =>
      automationActivityItemSchema.array().parse(toActivityItems(automationLog).slice(0, limit)),
    );
  },
};

export const fixtureApplicationSource = {
  list(query: ApplicationListQuery): Promise<ApplicationList> {
    return latency(() =>
      applicationListSchema.parse(
        queryApplications([...applications.values()].map(toApplicationListItem), query),
      ),
    );
  },

  get(id: string): Promise<ApplicationDetails> {
    return latency(() => applicationDetailsSchema.parse(findApplication(id)));
  },

  changeStatus(id: string, update: ApplicationStatusUpdate): Promise<ApplicationDetails> {
    return latency(() => {
      let next: ApplicationDetails;
      try {
        next = applyApplicationStatusChange(findApplication(id), update, {
          at: new Date().toISOString(),
          entryId: fixtureUuid(),
        });
      } catch (error) {
        if (error instanceof SameStatusError) {
          throw new ApiError(409, 'CONFLICT', [], undefined, { cause: error });
        }
        throw error;
      }
      const entry = next.history.at(-1);
      if (entry) beforeStatusChange.set(entry.id, findApplication(id));
      applications.set(id, next);
      forgetSaveToggle(next);
      return applicationDetailsSchema.parse(next);
    });
  },

  revertStatus(id: string, revert: ApplicationStatusRevert): Promise<ApplicationDetails> {
    return latency(() => {
      const before = beforeStatusChange.get(revert.entryId);
      let next: ApplicationDetails;
      try {
        if (!before) throw new StaleRevertError();
        next = revertApplicationStatusChange(findApplication(id), before, revert);
      } catch (error) {
        if (error instanceof StaleRevertError) {
          throw new ApiError(409, 'UNDO_EXPIRED', [], undefined, { cause: error });
        }
        throw error;
      }
      beforeStatusChange.delete(revert.entryId);
      applications.set(id, next);
      forgetSaveToggle(next);
      return applicationDetailsSchema.parse(next);
    });
  },

  addNote(id: string, input: ApplicationNoteInput): Promise<ApplicationDetails> {
    return latency(() => {
      const application = findApplication(id);
      const at = new Date().toISOString();
      const next: ApplicationDetails = {
        ...application,
        lastActivityAt: at,
        notes: [{ id: fixtureUuid(), text: input.text, at }, ...application.notes],
      };
      applications.set(id, next);
      forgetSaveToggle(next);
      return applicationDetailsSchema.parse(next);
    });
  },
};

export const fixtureAutomationSource = {
  settings(): Promise<AutomationSettings> {
    return latency(() => automationSettingsSchema.parse(automationSettings));
  },

  updateSettings(update: AutomationSettingsUpdate): Promise<AutomationSettings> {
    return latency(() => {
      // The server records consent at the moment automatic submissions get turned on.
      const authorizedNow = needsAuthorization(automationSettings, update);
      automationSettings = automationSettingsSchema.parse({
        ...automationSettings,
        ...update,
        ...(authorizedNow ? { automaticAuthorizedAt: new Date().toISOString() } : {}),
      });
      return automationSettings;
    });
  },

  status(): Promise<AutomationStatus> {
    return latency(() =>
      automationStatusSchema.parse(automationStatus(automationSettings, automationLog, Date.now())),
    );
  },

  log(query: AutomationLogQuery): Promise<AutomationLogPage> {
    return latency(() => {
      try {
        return automationLogPageSchema.parse(queryAutomationLog(automationLog, query));
      } catch (error) {
        return badCursor(error);
      }
    });
  },
};

export const fixtureSearchProfileSource = {
  list(): Promise<SearchProfile[]> {
    return latency(() =>
      searchProfileSchema
        .array()
        .parse(
          [...searchProfiles.values()].toSorted((a, b) => b.createdAt.localeCompare(a.createdAt)),
        ),
    );
  },

  create(input: SearchProfileInput): Promise<SearchProfile> {
    return latency(() => {
      const at = new Date().toISOString();
      const profile = searchProfileSchema.parse({
        ...input,
        id: fixtureUuid(),
        status: 'active',
        lastRunAt: null,
        foundCount: 0,
        createdAt: at,
        updatedAt: at,
      });
      searchProfiles.set(profile.id, profile);
      return profile;
    });
  },

  update(id: string, update: SearchProfileUpdate): Promise<SearchProfile> {
    return latency(() => {
      const profile = searchProfileSchema.parse({
        ...findSearchProfile(id),
        ...update,
        updatedAt: new Date().toISOString(),
      });
      searchProfiles.set(id, profile);
      return profile;
    });
  },

  remove(id: string): Promise<void> {
    return latency(() => {
      findSearchProfile(id);
      searchProfiles.delete(id);
    });
  },
};
