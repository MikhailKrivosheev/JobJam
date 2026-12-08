import type { VacancyListQuery } from '@jobjam/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureId } from './vacancies';

type Sources = typeof import('./sources');
let sources: Sources;

// Every test gets fresh in-memory data; `latency` runs on fake timers.
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  sources = await import('./sources');
});
afterEach(() => {
  vi.useRealTimers();
});

async function settle<T>(promise: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync();
  return promise;
}

const vacancyId = (index: number) => fixtureId('01938a10', index);
const savedTab: VacancyListQuery = {
  tab: 'saved',
  sources: [],
  workFormats: [],
  employmentTypes: [],
  skills: [],
  sort: 'newest',
  limit: 50,
};

async function board() {
  return (await settle(sources.fixtureApplicationSource.list({ sources: [] }))).items;
}
async function savedColumn() {
  return (await board()).filter((a) => a.status === 'saved').map((a) => a.vacancy.id);
}
async function savedVacancies() {
  const page = await settle(sources.fixtureVacancySource.list(savedTab));
  expect(page.counts.saved).toBe(page.items.length);
  return page.items.map((v) => v.id);
}
const save = (index: number, saved: boolean) =>
  settle(sources.fixtureVacancySource.updateUserState(vacancyId(index), { saved }));

describe('fixture sources: "saved" is the board\'s "Saved" column', () => {
  it('start with the saved tab and the column in agreement', async () => {
    const column = await savedColumn();
    expect(column.length).toBeGreaterThan(0);
    expect((await savedVacancies()).toSorted()).toEqual(column.toSorted());
  });

  it('put a saved vacancy on the board and take it off on unsave; undo brings the card back', async () => {
    // Vacancy 3 has no application yet.
    expect((await board()).some((a) => a.vacancy.id === vacancyId(3))).toBe(false);
    expect((await save(3, true)).saved).toBe(true);
    expect(await savedColumn()).toContain(vacancyId(3));
    expect(await savedVacancies()).toContain(vacancyId(3));

    const card = (await board()).find((a) => a.vacancy.id === vacancyId(3));
    expect((await save(3, false)).saved).toBe(false);
    expect((await board()).some((a) => a.vacancy.id === vacancyId(3))).toBe(false);
    expect(await savedVacancies()).not.toContain(vacancyId(3));

    await save(3, true);
    expect((await board()).find((a) => a.vacancy.id === vacancyId(3))?.id).toBe(card?.id);
  });

  it('move a discovered card to "Saved" and back on undo', async () => {
    // Vacancy 12 is in "Discovered".
    await save(12, true);
    expect(await savedColumn()).toContain(vacancyId(12));
    await save(12, false);
    const card = (await board()).find((a) => a.vacancy.id === vacancyId(12));
    expect(card?.status).toBe('discovered');
  });

  it('leave an application in progress alone', async () => {
    // Vacancy 5 has been applied to.
    const before = await settle(sources.fixtureVacancySource.get(vacancyId(5)));
    expect(before.applicationStatus).toBe('applied');
    expect(before.userState.saved).toBe(false);
    expect((await save(5, true)).saved).toBe(false);
    expect((await save(5, false)).saved).toBe(false);
    expect((await board()).find((a) => a.vacancy.id === vacancyId(5))?.status).toBe('applied');
  });

  it('show a card moved further on the board as no longer saved', async () => {
    const card = (await board()).find((a) => a.status === 'saved');
    if (!card) throw new Error('No saved card in the fixtures');
    await settle(sources.fixtureApplicationSource.changeStatus(card.id, { status: 'interview' }));
    expect(await savedVacancies()).not.toContain(card.vacancy.id);
  });
});

describe('fixture sources: undo of a status change', () => {
  it('restores the card as it was before a mistaken "applied"', async () => {
    const card = (await board()).find((a) => a.status === 'saved');
    if (!card) throw new Error('No saved card in the fixtures');
    const before = await settle(sources.fixtureApplicationSource.get(card.id));
    const applied = await settle(
      sources.fixtureApplicationSource.changeStatus(card.id, { status: 'applied' }),
    );
    expect(applied).toMatchObject({ mode: 'manual', submissionState: 'submitted' });
    expect(applied.appliedAt).not.toBeNull();
    const entryId = applied.history.at(-1)?.id ?? '';

    const undone = await settle(
      sources.fixtureApplicationSource.revertStatus(card.id, { entryId }),
    );
    expect(undone).toEqual(before);
    expect(await savedVacancies()).toContain(card.vacancy.id);

    // The same undo twice is a conflict, not a second change.
    const again = sources.fixtureApplicationSource.revertStatus(card.id, { entryId });
    const failed = expect(again).rejects.toMatchObject({ status: 409, code: 'UNDO_EXPIRED' });
    await vi.runAllTimersAsync();
    await failed;
  });
});
