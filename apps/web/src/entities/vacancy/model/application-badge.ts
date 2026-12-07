import type { ApplicationStatus } from '@jobjam/shared';

/** "Discovered" says nothing on a card that is already in the feed. */
export function applicationBadgeStatus(status: ApplicationStatus | null): ApplicationStatus | null {
  return status === 'discovered' ? null : status;
}
