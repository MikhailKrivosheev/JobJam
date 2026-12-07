'use client';

import type {
  AutomationLogKind,
  AutomationSettings,
  AutomationSettingsUpdate,
} from '@jobjam/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { getAutomationSource } from './source';

export function useAutomationSettings() {
  return useQuery({
    queryKey: queryKeys.automation.settings,
    queryFn: async () => (await getAutomationSource()).settings(),
  });
}

export function useAutomationStatus() {
  return useQuery({
    queryKey: queryKeys.automation.status,
    queryFn: async () => (await getAutomationSource()).status(),
  });
}

export function useAutomationLog(kinds: readonly AutomationLogKind[], limit: number) {
  return useInfiniteQuery({
    queryKey: queryKeys.automation.log(kinds, limit),
    queryFn: async ({ pageParam }) =>
      (await getAutomationSource()).log({ kinds: [...kinds], limit, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

/**
 * Optimistic settings update. The caller handles errors: a switch reverts silently with a toast,
 * a form also maps field errors.
 */
export function useUpdateAutomationSettings() {
  const client = useQueryClient();
  return useMutation({
    // One settings record: updates must land in the order they were made.
    scope: { id: 'automation-settings' },
    mutationFn: async (update: AutomationSettingsUpdate) =>
      (await getAutomationSource()).updateSettings(update),
    onMutate: async (update) => {
      await client.cancelQueries({ queryKey: queryKeys.automation.settings });
      const previous = client.getQueryData<AutomationSettings>(queryKeys.automation.settings);
      if (previous) {
        client.setQueryData<AutomationSettings>(queryKeys.automation.settings, {
          ...previous,
          ...update,
        });
      }
      return { previous };
    },
    onError: (_error, _update, context) => {
      if (context?.previous) {
        client.setQueryData(queryKeys.automation.settings, context.previous);
      }
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.automation.all }),
        // The Overview pill shows whether the agent is on and in which mode.
        client.invalidateQueries({ queryKey: queryKeys.overview.agent }),
      ]),
  });
}
