import {
  APPLICATION_STATUSES,
  applicationDetailsSchema,
  automationActivityItemSchema,
  automationLogItemSchema,
  automationSettingsSchema,
  automationStatusSchema,
  searchProfileSchema,
} from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { buildApplicationFixtures, queryApplications, toApplicationListItem } from './applications';
import {
  AUTOMATION_SETTINGS,
  automationStatus,
  buildAutomationLog,
  queryAutomationLog,
  toActivityItems,
} from './automation';
import { InvalidCursorError } from './query-vacancies';
import { buildSearchProfiles } from './search-profiles';
import { buildVacancyFixtures } from './vacancies';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const vacancies = buildVacancyFixtures(NOW);
const applications = buildApplicationFixtures(vacancies, NOW);
const items = applications.map(toApplicationListItem);

describe('application fixtures', () => {
  it('parse and fill every board column', () => {
    for (const application of applications) applicationDetailsSchema.parse(application);
    const statuses = new Set(applications.map((a) => a.status));
    expect([...statuses].sort()).toEqual([...APPLICATION_STATUSES].sort());
    expect(new Set(applications.map((a) => a.vacancy.id)).size).toBe(applications.length);
  });

  it('end every history with the current status and keep notes newest first', () => {
    for (const application of applications) {
      expect(application.history.at(-1)?.status).toBe(application.status);
      const times = application.notes.map((note) => note.at);
      expect(times).toEqual(times.toSorted().toReversed());
    }
    expect(applications.some((a) => a.statusSource === 'verified')).toBe(true);
    expect(applications.some((a) => a.coverLetter !== null)).toBe(true);
  });

  it('search by position or company and filter by source', () => {
    const byCompany = queryApplications(items, { q: 'stripe', sources: [] }).items;
    expect(byCompany.map((a) => a.vacancy.company.name)).toEqual(['Stripe']);
    const byTitle = queryApplications(items, { q: 'Backend', sources: [] }).items;
    expect(byTitle.every((a) => a.vacancy.title.includes('Backend'))).toBe(true);
    const hh = queryApplications(items, { sources: ['hh'] }).items;
    expect(hh.length).toBeGreaterThan(0);
    expect(hh.every((a) => a.vacancy.source === 'hh')).toBe(true);
    const all = queryApplications(items, { sources: [] }).items;
    expect(all.map((a) => a.lastActivityAt)).toEqual(
      all
        .map((a) => a.lastActivityAt)
        .toSorted()
        .toReversed(),
    );
  });
});

describe('automation fixtures', () => {
  const log = buildAutomationLog(vacancies, NOW);

  it('parse with the shared contracts', () => {
    automationSettingsSchema.parse(AUTOMATION_SETTINGS);
    automationLogItemSchema.array().parse(log);
    automationActivityItemSchema.array().parse(toActivityItems(log));
    automationStatusSchema.parse(automationStatus(AUTOMATION_SETTINGS, log, NOW));
  });

  it('page and filter the log, newest first', () => {
    const first = queryAutomationLog(log, { kinds: [], limit: 5 });
    expect(first.items).toHaveLength(5);
    expect(first.total).toBe(log.length);
    const second = queryAutomationLog(log, { kinds: [], limit: 5, cursor: first.nextCursor ?? '' });
    expect(second.items[0]?.at.localeCompare(first.items.at(-1)?.at ?? '')).toBeLessThanOrEqual(0);
    const failed = queryAutomationLog(log, { kinds: ['failed'], limit: 50 });
    expect(failed.items.every((item) => item.kind === 'failed' && item.reason !== null)).toBe(true);
    expect(() => queryAutomationLog(log, { kinds: [], limit: 5, cursor: 'x' })).toThrow(
      InvalidCursorError,
    );
  });

  it('leave pending confirmations out of the Overview feed', () => {
    expect(log.some((item) => item.kind === 'assisted_pending')).toBe(true);
    expect(toActivityItems(log)).toHaveLength(
      log.filter((item) => item.kind !== 'assisted_pending').length,
    );
  });
});

describe('search profile fixtures', () => {
  it('parse with the shared contracts', () => {
    const profiles = buildSearchProfiles(NOW);
    searchProfileSchema.array().parse(profiles);
    expect(profiles.some((p) => p.status === 'paused')).toBe(true);
  });
});
