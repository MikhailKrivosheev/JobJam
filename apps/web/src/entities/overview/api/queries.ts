'use client';

import type { OverviewPeriod } from '@jobjam/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { getOverviewSource } from './source';

export function useOverviewStats() {
  return useQuery({
    queryKey: queryKeys.overview.stats,
    queryFn: async () => (await getOverviewSource()).stats(),
  });
}

export function useActivity(period: OverviewPeriod) {
  return useQuery({
    queryKey: queryKeys.overview.activity(period),
    queryFn: async () => (await getOverviewSource()).activity(period),
    placeholderData: keepPreviousData,
  });
}

export function useSourceShares() {
  return useQuery({
    queryKey: queryKeys.overview.sources,
    queryFn: async () => (await getOverviewSource()).sources(),
  });
}

export function useAgentStatus() {
  return useQuery({
    queryKey: queryKeys.overview.agent,
    queryFn: async () => (await getOverviewSource()).agent(),
  });
}

export function useAutomationActivity(limit: number) {
  return useQuery({
    queryKey: queryKeys.overview.automation(limit),
    queryFn: async () => (await getOverviewSource()).automation(limit),
  });
}
