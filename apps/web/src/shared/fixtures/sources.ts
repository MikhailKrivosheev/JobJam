import {
  type ActivityPoint,
  activityPointSchema,
  type AgentStatus,
  agentStatusSchema,
  applyVacancyUserStateUpdate,
  type AutomationActivityItem,
  automationActivityItemSchema,
  type OverviewPeriod,
  type OverviewStats,
  overviewStatsSchema,
  type SourceShare,
  sourceShareSchema,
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
  AGENT_STATUS,
  buildActivity,
  buildAutomationActivity,
  OVERVIEW_STATS,
  SOURCE_SHARES,
} from './overview';
import { InvalidCursorError, queryVacancies } from './query-vacancies';
import { buildVacancyFixtures, toListItem } from './vacancies';

// Dev-only data. Loaded through a dynamic import that production builds drop entirely.

const loadedAt = Date.now();
// In memory: marks survive client-side navigation and reset on reload (product decision Q2).
const vacancies = new Map(buildVacancyFixtures(loadedAt).map((v) => [v.id, v]));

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

function findVacancy(id: string): VacancyDetails {
  const vacancy = vacancies.get(id);
  if (!vacancy) throw new ApiError(404, 'NOT_FOUND');
  return vacancy;
}

export const fixtureVacancySource = {
  list(query: VacancyListQuery): Promise<VacancyPage> {
    return latency(() => {
      try {
        const items = [...vacancies.values()].map(toListItem);
        return vacancyPageSchema.parse(queryVacancies(items, query));
      } catch (error) {
        if (error instanceof InvalidCursorError) {
          throw new ApiError(400, 'BAD_REQUEST', [], undefined, { cause: error });
        }
        throw error;
      }
    });
  },

  get(id: string): Promise<VacancyDetails> {
    return latency(() => vacancyDetailsSchema.parse(findVacancy(id)));
  },

  updateUserState(id: string, update: VacancyUserStateUpdate): Promise<VacancyUserState> {
    return latency(() => {
      const vacancy = findVacancy(id);
      const userState = applyVacancyUserStateUpdate(vacancy.userState, update);
      vacancies.set(id, { ...vacancy, userState });
      return userState;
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
    return latency(() => agentStatusSchema.parse(AGENT_STATUS));
  },
  automation(limit: number): Promise<AutomationActivityItem[]> {
    return latency(() =>
      automationActivityItemSchema
        .array()
        .parse(buildAutomationActivity([...vacancies.values()], loadedAt).slice(0, limit)),
    );
  },
};
