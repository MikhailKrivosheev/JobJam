'use client';

import { useSearchParams } from 'next/navigation';
import { type DevState, parseDevState } from './dev-state';

/** `?state=loading|empty|error` previews widget states in development; ignored in production. */
export function useDevState(): DevState | null {
  const params = useSearchParams();
  if (process.env.NODE_ENV === 'production') return null;
  return parseDevState(params.get('state'));
}
