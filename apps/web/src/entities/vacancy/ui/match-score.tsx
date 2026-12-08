'use client';

import type { VacancyMatchSummary } from '@jobjam/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { ringFills, type ScoreTone, scoreTone } from '../model/score';

const TONE_TEXT: Record<ScoreTone, string> = {
  high: 'text-success',
  medium: 'text-warning',
  low: 'text-subtle',
};

/** Decorative rings, filled in order; the percentage next to them carries the meaning. */
export function ScoreRings({
  score,
  count = 5,
  className,
}: {
  score: number;
  count?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn('inline-flex items-center gap-1', TONE_TEXT[scoreTone(score)], className)}
    >
      {ringFills(score, count).map((fill, i) => (
        <svg key={i} viewBox="0 0 14 14" className="size-3.5 -rotate-90">
          <circle
            cx="7"
            cy="7"
            r="5"
            fill="none"
            strokeWidth="2.25"
            className="stroke-current opacity-25"
          />
          {fill > 0 && (
            <circle
              cx="7"
              cy="7"
              r="5"
              fill="none"
              strokeWidth="2.25"
              pathLength={100}
              strokeDasharray={`${String(fill * 100)} 100`}
              strokeLinecap={fill < 1 ? 'round' : 'butt'}
              className="stroke-current"
            />
          )}
        </svg>
      ))}
    </span>
  );
}

export function MatchScore({
  match,
  rings = 5,
  hiddenLabel = true,
  className,
}: {
  match: VacancyMatchSummary | null;
  rings?: number;
  /** Off where a visible "Match Score" label already sits next to it. */
  hiddenLabel?: boolean;
  className?: string;
}) {
  const t = useTranslations('vacancy');
  const format = useFormatter();
  if (!match) {
    return <span className={cn('text-sm text-subtle', className)}>{t('noAnalysis')}</span>;
  }
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="text-sm font-medium text-foreground tabular-nums">
        {hiddenLabel && <span className="sr-only">{t('matchScore')} </span>}
        {format.number(match.overallScore / 100, { style: 'percent' })}
      </span>
      <ScoreRings score={match.overallScore} count={rings} />
    </span>
  );
}
