'use client';

import {
  type ApplicationDetails,
  type ApplicationList,
  type ApplicationListQuery,
  type ApplicationNoteInput,
  type ApplicationStatusUpdate,
} from '@jobjam/shared';
import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';
import { getApplicationSource } from './source';

export function useApplications(query: ApplicationListQuery) {
  return useQuery({
    queryKey: queryKeys.applications.list(query),
    queryFn: async () => (await getApplicationSource()).list(query),
    placeholderData: keepPreviousData,
  });
}

export function useApplication(id: string | null) {
  return useQuery({
    queryKey: queryKeys.applications.detail(id ?? ''),
    queryFn: id === null ? skipToken : async () => (await getApplicationSource()).get(id),
  });
}

/** Moves the card at once in every cached list; the details get the server's history entry. */
export function useChangeApplicationStatus(id: string) {
  const client = useQueryClient();
  const { apiError } = useErrorText();
  return useMutation({
    // Moves of one card run in order, so a quick second move cannot finish before the first.
    scope: { id: `application-status:${id}` },
    mutationFn: async (update: ApplicationStatusUpdate) =>
      (await getApplicationSource()).changeStatus(id, update),
    onMutate: async (update) => {
      await client.cancelQueries({ queryKey: queryKeys.applications.lists });
      const snapshot = client.getQueriesData<ApplicationList>({
        queryKey: queryKeys.applications.lists,
      });
      const at = new Date().toISOString();
      client.setQueriesData<ApplicationList>({ queryKey: queryKeys.applications.lists }, (list) =>
        list
          ? {
              items: list.items.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      status: update.status,
                      statusSource: 'manual',
                      statusChangedAt: at,
                      lastActivityAt: at,
                    }
                  : item,
              ),
            }
          : list,
      );
      return { snapshot };
    },
    onSuccess: (details) => {
      client.setQueryData<ApplicationDetails>(queryKeys.applications.detail(id), details);
    },
    onError: (error, _update, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data);
      toast.error(apiError(error));
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.applications.lists }),
        // Vacancy cards show the pipeline status as a badge.
        client.invalidateQueries({ queryKey: queryKeys.vacancies.all }),
      ]),
  });
}

export function useAddApplicationNote(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: ApplicationNoteInput) =>
      (await getApplicationSource()).addNote(id, input),
    onSuccess: (details) => {
      client.setQueryData<ApplicationDetails>(queryKeys.applications.detail(id), details);
      return client.invalidateQueries({ queryKey: queryKeys.applications.lists });
    },
  });
}
