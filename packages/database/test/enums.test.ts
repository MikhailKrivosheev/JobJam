import {
  APPLICATION_STATUSES,
  AUTOMATION_MODES,
  COVER_LETTER_TONES,
  EMPLOYMENT_TYPES,
  INTEGRATION_STATUSES,
  LOCALES,
  NOTIFICATION_TYPES,
  SENIORITY_LEVELS,
  STATUS_CHANGE_SOURCES,
  WORK_FORMATS,
} from '@jobjam/shared';
import { describe, expect, it } from 'vitest';
import { $Enums } from '../src/index.js';

// Prisma enums are duplicated as Zod enums in @jobjam/shared; they must not drift apart.
const PAIRS = [
  ['Locale', $Enums.Locale, LOCALES],
  ['ApplicationStatus', $Enums.ApplicationStatus, APPLICATION_STATUSES],
  ['StatusChangeSource', $Enums.StatusChangeSource, STATUS_CHANGE_SOURCES],
  ['AutomationMode', $Enums.AutomationMode, AUTOMATION_MODES],
  ['IntegrationStatus', $Enums.IntegrationStatus, INTEGRATION_STATUSES],
  ['WorkFormat', $Enums.WorkFormat, WORK_FORMATS],
  ['EmploymentType', $Enums.EmploymentType, EMPLOYMENT_TYPES],
  ['SeniorityLevel', $Enums.SeniorityLevel, SENIORITY_LEVELS],
  ['CoverLetterTone', $Enums.CoverLetterTone, COVER_LETTER_TONES],
  ['NotificationType', $Enums.NotificationType, NOTIFICATION_TYPES],
] as const;

// Compile-time check in both directions for each pair.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const typeChecks: [
  Same<$Enums.Locale, (typeof LOCALES)[number]>,
  Same<$Enums.ApplicationStatus, (typeof APPLICATION_STATUSES)[number]>,
  Same<$Enums.StatusChangeSource, (typeof STATUS_CHANGE_SOURCES)[number]>,
  Same<$Enums.AutomationMode, (typeof AUTOMATION_MODES)[number]>,
  Same<$Enums.IntegrationStatus, (typeof INTEGRATION_STATUSES)[number]>,
  Same<$Enums.WorkFormat, (typeof WORK_FORMATS)[number]>,
  Same<$Enums.EmploymentType, (typeof EMPLOYMENT_TYPES)[number]>,
  Same<$Enums.SeniorityLevel, (typeof SENIORITY_LEVELS)[number]>,
  Same<$Enums.CoverLetterTone, (typeof COVER_LETTER_TONES)[number]>,
  Same<$Enums.NotificationType, (typeof NOTIFICATION_TYPES)[number]>,
] = [true, true, true, true, true, true, true, true, true, true];

describe('Prisma enums match @jobjam/shared', () => {
  it.each(PAIRS)('%s', (_name, prismaEnum, sharedValues) => {
    expect(Object.values(prismaEnum).sort()).toEqual([...sharedValues].sort());
  });

  it('type-level checks hold', () => {
    expect(typeChecks.every(Boolean)).toBe(true);
  });
});
