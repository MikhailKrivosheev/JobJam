'use client';

import { sessionsResponseSchema } from '@jobjam/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';
import { sortSessions } from './describe-session';

export function useSessions() {
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => apiRequest('/auth/sessions', { schema: sessionsResponseSchema }),
    select: (data) => sortSessions(data.sessions),
  });
}
