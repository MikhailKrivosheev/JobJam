import type {
  SourceKey,
  VacancyDetails,
  VacancyListItem,
  VacancyMatch,
  VacancyRecommendation,
} from '@jobjam/shared';
import { PROFILE_SKILLS, VACANCY_ROWS, type VacancyRow } from './vacancy-rows';
import {
  analysisTexts,
  companyAbout,
  conditionsFor,
  descriptionFor,
  familyTexts,
} from './vacancy-texts';

const HOUR = 3_600_000;

export function fixtureId(prefix: string, index: number): string {
  return `${prefix}-0000-7000-8000-${String(index + 1).padStart(12, '0')}`;
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'company'
  );
}

function sourceUrl(key: SourceKey, company: string, index: number): string {
  const n = String(91_000_000 + index * 7_919);
  switch (key) {
    case 'hh':
      return `https://hh.ru/vacancy/${n}`;
    case 'habr':
      return `https://career.habr.com/vacancies/${String(1_000_100 + index)}`;
    case 'telegram':
      return `https://t.me/devjobs_feed/${String(4_200 + index)}`;
    case 'greenhouse':
      return `https://boards.greenhouse.io/${slug(company)}/jobs/${n}`;
    case 'lever':
      return `https://jobs.lever.co/${slug(company)}/${n}`;
    case 'ashby':
      return `https://jobs.ashbyhq.com/${slug(company)}/${n}`;
    case 'linkedin':
      return `https://www.linkedin.com/jobs/view/${n}`;
    case 'indeed':
      return `https://www.indeed.com/viewjob?jk=${n}`;
    case 'rss':
    case 'mock':
      return `https://example.com/jobs/${n}`;
  }
}

export function recommendationFor(score: number): VacancyRecommendation {
  if (score >= 75) return 'strong_match';
  if (score >= 55) return 'possible_match';
  return 'poor_match';
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function buildListItem(row: VacancyRow, index: number, now: number): VacancyListItem {
  const discoveredAt = now - row.hoursAgo * HOUR;
  return {
    id: fixtureId('01938a10', index),
    title: row.title,
    company: { name: row.company, logoUrl: null },
    salary: row.salary
      ? { min: row.salary[0], max: row.salary[1], currency: row.salary[2], period: row.salary[3] }
      : null,
    location: row.location,
    workFormat: row.format,
    employmentType: row.employment,
    seniority: row.seniority,
    skills: [...row.skills],
    sources: row.sources.map((key, i) => ({
      key,
      url: sourceUrl(key, row.company, index),
      // The second sighting of a merged vacancy came later.
      publishedAt: new Date(discoveredAt - (3 - i) * HOUR).toISOString(),
    })),
    discoveredAt: new Date(discoveredAt).toISOString(),
    match:
      row.score === null
        ? null
        : { overallScore: row.score, recommendation: recommendationFor(row.score) },
    // `saved` and the pipeline status are set from the application fixtures, which own them.
    userState: {
      saved: false,
      ignored: row.state?.ignored ?? false,
      interesting: row.state?.interesting ?? false,
    },
    applicationStatus: null,
  };
}

function buildAnalysis(row: VacancyRow, index: number): VacancyMatch | null {
  if (row.score === null) return null;
  const matched = row.skills.filter((skill) => PROFILE_SKILLS.has(skill));
  const missing = row.skills.filter((skill) => !PROFILE_SKILLS.has(skill));
  const wobble = ((index * 37) % 11) - 5;
  const texts = analysisTexts({
    lang: row.lang,
    matched,
    missing,
    total: row.skills.length,
    hasSalary: row.salary !== null,
    remote: row.format === 'remote',
    englishLevel: row.englishLevel,
  });
  return {
    overallScore: row.score,
    skillsScore: clampScore((matched.length / Math.max(1, row.skills.length)) * 100),
    experienceScore: clampScore(row.score + 4 + wobble),
    salaryScore: row.salary === null ? 50 : clampScore(row.score + 8 - wobble),
    locationScore: row.format === 'remote' ? 100 : row.format === 'hybrid' ? 70 : 40,
    languageScore: row.englishLevel === 'C1' ? 65 : row.englishLevel ? 85 : 100,
    matchedSkills: matched,
    missingSkills: missing,
    recommendation: recommendationFor(row.score),
    ...texts,
  };
}

function buildDetails(row: VacancyRow, index: number, now: number): VacancyDetails {
  const item = buildListItem(row, index, now);
  const texts = familyTexts(row.lang, row.family);
  return {
    ...item,
    company: {
      ...item.company,
      about: companyAbout(row.lang, row.company),
      website: null,
      size: index % 3 === 0 ? '1000+' : index % 3 === 1 ? '200–1000' : '50–200',
      industry: null,
    },
    description: descriptionFor(row.lang, row.family, row.title),
    requirements: [...texts.requirements],
    responsibilities: [...texts.responsibilities],
    conditions: [...conditionsFor(row.lang)],
    languages: [
      ...(row.lang === 'ru' ? [{ code: 'ru', level: 'native' as const }] : []),
      ...(row.englishLevel ? [{ code: 'en', level: row.englishLevel }] : []),
    ],
    analysis: buildAnalysis(row, index),
  };
}

/** Built once per page load, relative to that moment. */
export function buildVacancyFixtures(now: number): VacancyDetails[] {
  return VACANCY_ROWS.map((row, index) => buildDetails(row, index, now));
}

export function toListItem(details: VacancyDetails): VacancyListItem {
  return {
    id: details.id,
    title: details.title,
    company: { name: details.company.name, logoUrl: details.company.logoUrl },
    salary: details.salary,
    location: details.location,
    workFormat: details.workFormat,
    employmentType: details.employmentType,
    seniority: details.seniority,
    skills: details.skills,
    sources: details.sources,
    discoveredAt: details.discoveredAt,
    match: details.match,
    userState: details.userState,
    applicationStatus: details.applicationStatus,
  };
}
