import type { ApplicationStatus } from '@jobjam/shared';

/** "Discovered" says nothing on a card that is already in the feed; "saved" is the bookmark. */
export function applicationBadgeStatus(status: ApplicationStatus | null): ApplicationStatus | null {
  return status === 'discovered' || status === 'saved' ? null : status;
}
