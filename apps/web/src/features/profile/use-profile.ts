'use client';

import { profileSchema } from '@jobjam/shared';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/query-keys';

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.profile,
    queryFn: () => apiRequest('/me/profile', { schema: profileSchema }),
  });
}
