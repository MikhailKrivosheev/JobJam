'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { INTEGRATION_CATALOG } from '../model/catalog';

// No integrations API yet (Phase 3+): the catalog is the truth in every build, nothing is connected.
export function useIntegrations() {
  return useQuery({
    queryKey: queryKeys.integrations.all,
    queryFn: () => Promise.resolve([...INTEGRATION_CATALOG]),
    staleTime: Infinity,
  });
}
