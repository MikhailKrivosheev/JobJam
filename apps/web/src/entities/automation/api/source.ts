import type {
  AutomationLogPage,
  AutomationLogQuery,
  AutomationSettings,
  AutomationSettingsUpdate,
  AutomationStatus,
} from '@jobjam/shared';
import { ApiError } from '@/shared/api/api-error';

export interface AutomationDataSource {
  settings(): Promise<AutomationSettings>;
  updateSettings(update: AutomationSettingsUpdate): Promise<AutomationSettings>;
  status(): Promise<AutomationStatus>;
  log(query: AutomationLogQuery): Promise<AutomationLogPage>;
}

// Production until the automation API exists (Phase 6): settings are "not found", the log is empty.
const emptySource: AutomationDataSource = {
  settings: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  updateSettings: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  status: () => Promise.reject(new ApiError(404, 'NOT_FOUND')),
  log: () => Promise.resolve({ items: [], nextCursor: null, total: 0 }),
};

let source: Promise<AutomationDataSource> | undefined;

export function getAutomationSource(): Promise<AutomationDataSource> {
  // NODE_ENV is inlined at build time, so production bundles drop the fixtures chunk.
  source ??=
    process.env.NODE_ENV === 'production'
      ? Promise.resolve(emptySource)
      : import('@/shared/fixtures/sources').then((m) => m.fixtureAutomationSource);
  return source;
}
