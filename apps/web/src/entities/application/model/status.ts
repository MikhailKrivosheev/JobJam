import type { ApplicationStatus } from '@jobjam/shared';
import type { StatusTone } from '@/shared/ui/status-dot';

// Purple is kept for actions and the agent; statuses use the neutral and signal tones.
export const STATUS_TONE = {
  discovered: 'neutral',
  saved: 'neutral',
  ready_to_apply: 'info',
  applied: 'info',
  viewed: 'info',
  responded: 'success',
  interview: 'warning',
  offer: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
} as const satisfies Record<ApplicationStatus, StatusTone>;
