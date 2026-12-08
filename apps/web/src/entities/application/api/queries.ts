'use client';

import {
  type ApplicationDetails,
  type ApplicationList,
  type ApplicationListQuery,
  type ApplicationNoteInput,
  type ApplicationStatus,
  type ApplicationStatusRevert,
  type ApplicationStatusUpdate,
} from '@jobjam/shared';
import {
  keepPreviousData,
  type QueryClient,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { useErrorText } from '@/shared/i18n/use-error-text';
import { toast } from '@/shared/ui/toaster';
import { type ApplicationDataSource, getApplicationSource } from './source';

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

/** Shows the card in `status` at once in every cached list; returns the lists to roll back to. */
async function moveInLists(client: QueryClient, id: string, status: ApplicationStatus) {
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
              ? { ...item, status, statusSource: 'manual', statusChangedAt: at, lastActivityAt: at }
              : item,
          ),
        }
      : list,
  );
  return { snapshot };
}

function useStatusMutation<Variables>(
  id: string,
  {
    request,
    optimisticStatus,
  }: {
    request: (source: ApplicationDataSource, variables: Variables) => Promise<ApplicationDetails>;
    optimisticStatus: (variables: Variables) => ApplicationStatus;
  },
) {
  const client = useQueryClient();
  const { apiError } = useErrorText();
  return useMutation({
    // Moves and undos of one card run in order, so a quick second one cannot finish first.
    scope: { id: `application-status:${id}` },
    mutationFn: async (variables: Variables) => request(await getApplicationSource(), variables),
    onMutate: (variables) => moveInLists(client, id, optimisticStatus(variables)),
    onSuccess: (details) => {
      client.setQueryData<ApplicationDetails>(queryKeys.applications.detail(id), details);
    },
    onError: (error, _variables, context) => {
      for (const [key, data] of context?.snapshot ?? []) client.setQueryData(key, data);
      toast.error(apiError(error));
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.applications.lists }),
        // Vacancy cards show the pipeline status as a badge and "saved" follows it.
        client.invalidateQueries({ queryKey: queryKeys.vacancies.all }),
      ]),
  });
}

/** Moves the card at once in every cached list; the details get the server's history entry. */
export function useChangeApplicationStatus(id: string) {
  return useStatusMutation(id, {
    request: (source, update: ApplicationStatusUpdate) => source.changeStatus(id, update),
    optimisticStatus: (update) => update.status,
  });
}

/** Undo of the latest move: the server restores every field from before it, not just the status. */
export function useRevertApplicationStatus(id: string) {
  return useStatusMutation(id, {
    request: (source, { entryId }: ApplicationStatusRevert & { restores: ApplicationStatus }) =>
      source.revertStatus(id, { entryId }),
    optimisticStatus: ({ restores }) => restores,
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
