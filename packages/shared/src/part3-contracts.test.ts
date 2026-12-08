import { describe, expect, it } from 'vitest';
import {
  type ApplicationDetails,
  applicationDetailsSchema,
  applicationNoteInputSchema,
  applicationStatusUpdateSchema,
  applyApplicationStatusChange,
  revertApplicationStatusChange,
  SameStatusError,
  StaleRevertError,
} from './application.js';
import {
  type AutomationSettings,
  automationSettingsSchema,
  automationSettingsUpdateSchema,
  needsAuthorization,
} from './automation.js';
import { integrationInfoSchema } from './integration.js';
import {
  type SearchProfileInput,
  searchProfileInputSchema,
  searchProfileUpdateSchema,
} from './search-profile.js';

const id = (n: number) => `01938a30-0000-7000-8000-${String(n).padStart(12, '0')}`;

const application: ApplicationDetails = {
  id: id(1),
  vacancy: {
    id: id(2),
    title: 'Frontend Engineer',
    company: { name: 'Notion', logoUrl: null },
    salary: null,
    location: null,
    workFormat: 'remote',
    source: 'greenhouse',
    url: 'https://boards.greenhouse.io/notion/jobs/1',
  },
  status: 'saved',
  statusSource: 'manual',
  statusChangedAt: '2026-12-01T10:00:00.000Z',
  appliedAt: null,
  matchScore: 84,
  lastActivityAt: '2026-12-01T10:00:00.000Z',
  nextAction: { type: 'apply', dueAt: null },
  mode: null,
  submissionState: null,
  history: [
    {
      id: id(3),
      from: null,
      status: 'saved',
      source: 'manual',
      at: '2026-12-01T10:00:00.000Z',
      note: null,
    },
  ],
  notes: [],
  coverLetter: null,
};

describe('application contracts', () => {
  it('parses details and rejects a non-http vacancy link', () => {
    expect(applicationDetailsSchema.parse(application)).toEqual(application);
    const unsafe = { ...application, vacancy: { ...application.vacancy, url: 'javascript:x' } };
    expect(applicationDetailsSchema.safeParse(unsafe).success).toBe(false);
  });

  it('accepts only known statuses and trimmed non-empty notes', () => {
    expect(applicationStatusUpdateSchema.safeParse({ status: 'interview' }).success).toBe(true);
    expect(applicationStatusUpdateSchema.safeParse({ status: 'submitted' }).success).toBe(false);
    expect(applicationNoteInputSchema.safeParse({ text: '   ' }).error?.issues[0]?.message).toBe(
      'required',
    );
    expect(applicationNoteInputSchema.parse({ text: '  Call back  ' }).text).toBe('Call back');
  });

  it('changes status with a manual history entry and sets appliedAt once', () => {
    const at = '2026-12-02T09:00:00.000Z';
    const applied = applyApplicationStatusChange(
      application,
      { status: 'applied', note: 'Sent via site' },
      { at, entryId: id(4) },
    );
    expect(applied).toMatchObject({
      status: 'applied',
      statusSource: 'manual',
      statusChangedAt: at,
      lastActivityAt: at,
      appliedAt: at,
      nextAction: { type: 'follow_up', dueAt: null },
    });
    expect(applied.history.at(-1)).toEqual({
      id: id(4),
      from: 'saved',
      status: 'applied',
      source: 'manual',
      at,
      note: 'Sent via site',
    });

    const later = '2026-12-05T09:00:00.000Z';
    const rejected = applyApplicationStatusChange(
      applied,
      { status: 'rejected' },
      { at: later, entryId: id(5) },
    );
    expect(rejected.appliedAt).toBe(at);
    expect(rejected.nextAction).toBeNull();
    expect(rejected.history).toHaveLength(3);
  });

  it("records a hand-marked submission as the user's, never the agent's", () => {
    const at = '2026-12-02T09:00:00.000Z';
    const ready = { ...application, status: 'ready_to_apply' as const, mode: 'assisted' as const };
    const sent = applyApplicationStatusChange(ready, { status: 'applied' }, { at, entryId: id(8) });
    expect(sent).toMatchObject({ mode: 'manual', submissionState: 'submitted', appliedAt: at });

    // Already sent by the agent: a later manual move keeps who sent it.
    const byAgent = { ...sent, mode: 'automatic' as const };
    const moved = applyApplicationStatusChange(
      byAgent,
      { status: 'interview' },
      { at: '2026-12-03T09:00:00.000Z', entryId: id(9) },
    );
    expect(moved.mode).toBe('automatic');
  });

  it('labels where the submitted letter came from', () => {
    const letter = {
      text: 'Hello',
      language: 'en',
      origin: 'ai_edited_by_user',
      createdAt: '2026-12-01T10:00:00.000Z',
    };
    expect(
      applicationDetailsSchema.safeParse({ ...application, coverLetter: letter }).success,
    ).toBe(true);
    const unknown = { ...application, coverLetter: { ...letter, origin: 'magic' } };
    expect(applicationDetailsSchema.safeParse(unknown).success).toBe(false);
  });

  it('allows moving back but never to the same status', () => {
    const back = applyApplicationStatusChange(
      { ...application, status: 'interview' },
      { status: 'viewed' },
      { at: '2026-12-03T00:00:00.000Z', entryId: id(6) },
    );
    expect(back.status).toBe('viewed');
    expect(() =>
      applyApplicationStatusChange(
        application,
        { status: 'saved' },
        { at: '2026-12-03T00:00:00.000Z', entryId: id(7) },
      ),
    ).toThrow(SameStatusError);
  });
});

const settings: AutomationSettings = {
  enabled: true,
  mode: 'assisted',
  dailyLimit: 10,
  minScore: 75,
  minSalary: { amount: 3000, currency: 'USD' },
  locations: [],
  workFormats: ['remote'],
  employmentTypes: ['full_time', 'contract'],
  sources: ['hh', 'habr'],
  automaticAuthorizedAt: null,
  excludedCompanies: ['Acme'],
  excludedKeywords: ['crypto'],
  searchProfileIds: [],
  applicationLanguage: 'auto',
  coverLetter: { tone: 'concise', customInstructions: '' },
};

describe('revertApplicationStatusChange', () => {
  const at = '2026-12-02T09:00:00.000Z';
  const applied = applyApplicationStatusChange(
    application,
    { status: 'applied' },
    { at, entryId: id(10) },
  );

  it('undoes a mistaken "applied" without leaving a send date or sender', () => {
    expect(applied).toMatchObject({ appliedAt: at, mode: 'manual', submissionState: 'submitted' });
    const undone = revertApplicationStatusChange(applied, application, { entryId: id(10) });
    expect(undone).toEqual(application);
  });

  it('keeps notes written after the change', () => {
    const note = { id: id(11), text: 'Called HR', at: '2026-12-02T10:00:00.000Z' };
    const withNote = { ...applied, notes: [note], lastActivityAt: note.at };
    const undone = revertApplicationStatusChange(withNote, application, { entryId: id(10) });
    expect(undone).toMatchObject({ status: 'saved', appliedAt: null, notes: [note] });
    expect(undone.lastActivityAt).toBe(note.at);
  });

  it('refuses anything but the latest change', () => {
    const rejected = applyApplicationStatusChange(
      applied,
      { status: 'rejected' },
      { at: '2026-12-03T09:00:00.000Z', entryId: id(12) },
    );
    expect(() => revertApplicationStatusChange(rejected, application, { entryId: id(10) })).toThrow(
      StaleRevertError,
    );
    expect(() => revertApplicationStatusChange(rejected, applied, { entryId: id(10) })).toThrow(
      StaleRevertError,
    );
  });
});

describe('automation contracts', () => {
  it('parses settings and bounds the daily limit and score', () => {
    expect(automationSettingsSchema.parse(settings)).toEqual(settings);
    expect(automationSettingsSchema.safeParse({ ...settings, dailyLimit: 0 }).success).toBe(false);
    expect(automationSettingsSchema.safeParse({ ...settings, dailyLimit: 51 }).success).toBe(false);
    expect(automationSettingsSchema.safeParse({ ...settings, minScore: 101 }).success).toBe(false);
  });

  it('rejects a non-positive minimum salary and blank list items', () => {
    const zero = { ...settings, minSalary: { amount: 0, currency: 'USD' } };
    expect(automationSettingsSchema.safeParse(zero).success).toBe(false);
    const blank = { ...settings, excludedCompanies: ['  '] };
    expect(automationSettingsSchema.safeParse(blank).success).toBe(false);
  });

  it('takes partial strict updates with at least one field', () => {
    expect(automationSettingsUpdateSchema.safeParse({ enabled: false }).success).toBe(true);
    // Consent is recorded by the server, never sent by the client.
    const forged = { automaticAuthorizedAt: '2026-12-01T00:00:00.000Z' };
    expect(automationSettingsUpdateSchema.safeParse(forged).success).toBe(false);
    expect(automationSettingsUpdateSchema.safeParse({}).success).toBe(false);
    expect(automationSettingsUpdateSchema.safeParse({ userId: id(1) }).success).toBe(false);
  });
});

describe('needsAuthorization', () => {
  it('asks when the result turns on automatic submissions', () => {
    expect(needsAuthorization({ enabled: true, mode: 'assisted' }, { mode: 'automatic' })).toBe(
      true,
    );
    expect(needsAuthorization({ enabled: false, mode: 'automatic' }, { enabled: true })).toBe(true);
  });

  it('does not ask for anything else', () => {
    expect(needsAuthorization({ enabled: false, mode: 'assisted' }, { mode: 'automatic' })).toBe(
      false,
    );
    expect(needsAuthorization({ enabled: true, mode: 'automatic' }, { sources: ['hh'] })).toBe(
      false,
    );
    expect(needsAuthorization({ enabled: true, mode: 'automatic' }, { enabled: false })).toBe(
      false,
    );
    expect(needsAuthorization({ enabled: false, mode: 'manual' }, { enabled: true })).toBe(false);
  });
});

const profile: SearchProfileInput = {
  name: 'Senior Frontend',
  titles: ['Senior Frontend Developer'],
  keywords: [],
  excludedKeywords: [],
  technologies: ['React'],
  salaryMin: 250_000,
  salaryMax: 400_000,
  currency: 'RUB',
  locations: [],
  workFormats: ['remote'],
  employmentTypes: [],
  seniority: ['senior'],
  englishLevel: 'B2',
  sources: ['hh'],
  frequency: 'daily',
};

function issues(value: unknown) {
  const result = searchProfileInputSchema.safeParse(value);
  return result.success ? [] : result.error.issues.map((i) => `${i.path.join('.')}:${i.message}`);
}

describe('search profile contracts', () => {
  it('accepts a full profile', () => {
    expect(issues(profile)).toEqual([]);
  });

  it('requires a name and at least one title, keyword or technology', () => {
    expect(issues({ ...profile, name: '  ' })).toEqual(['name:required']);
    expect(issues({ ...profile, titles: [], technologies: [] })).toEqual([
      'titles:search_terms_required',
    ]);
    expect(issues({ ...profile, titles: [], technologies: [], keywords: ['react'] })).toEqual([]);
  });

  it('checks the salary range and its currency', () => {
    expect(issues({ ...profile, salaryMin: 500_000 })).toEqual(['salaryMax:salary_range']);
    expect(issues({ ...profile, salaryMax: null, salaryMin: 500_000 })).toEqual([]);
    expect(issues({ ...profile, currency: null })).toEqual(['currency:currency_required']);
    expect(issues({ ...profile, salaryMin: null, salaryMax: null, currency: null })).toEqual([]);
  });

  it('validates partial updates, including pause and resume', () => {
    expect(searchProfileUpdateSchema.safeParse({ status: 'paused' }).success).toBe(true);
    expect(searchProfileUpdateSchema.safeParse({}).success).toBe(false);
    expect(searchProfileUpdateSchema.safeParse({ salaryMin: 5, salaryMax: 4 }).success).toBe(false);
  });
});

describe('integration contracts', () => {
  it('knows the planned and not-yet-stored statuses', () => {
    const base = {
      key: 'hh',
      plannedCapabilities: { search: true, apply: true, statusSync: true },
      notes: ['official_api'],
      connectedAt: null,
      lastSyncedAt: null,
    };
    for (const status of ['not_connected', 'connected', 'error', 'coming_soon']) {
      expect(integrationInfoSchema.safeParse({ ...base, status }).success).toBe(true);
    }
    expect(integrationInfoSchema.safeParse({ ...base, status: 'working' }).success).toBe(false);
    const linkedin = { ...base, key: 'linkedin', status: 'coming_soon' };
    expect(integrationInfoSchema.safeParse(linkedin).success).toBe(true);
    const unknown = { ...base, key: 'monster', status: 'coming_soon' };
    expect(integrationInfoSchema.safeParse(unknown).success).toBe(false);
  });
});
