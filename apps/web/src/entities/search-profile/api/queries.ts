'use client';

import type { SearchProfile, SearchProfileInput, SearchProfileUpdate } from '@jobjam/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/query-keys';
import { getSearchProfileSource } from './source';

export function useSearchProfiles() {
  return useQuery({
    queryKey: queryKeys.searchProfiles.all,
    queryFn: async () => (await getSearchProfileSource()).list(),
  });
}

type ProfilesSnapshot = { previous: SearchProfile[] | undefined };

function useProfilesCache() {
  const client = useQueryClient();
  const key = queryKeys.searchProfiles.all;
  return {
    async patch(change: (list: SearchProfile[]) => SearchProfile[]): Promise<ProfilesSnapshot> {
      await client.cancelQueries({ queryKey: key });
      const previous = client.getQueryData<SearchProfile[]>(key);
      if (previous) client.setQueryData(key, change(previous));
      return { previous };
    },
    restore(snapshot: ProfilesSnapshot | undefined) {
      if (snapshot?.previous) client.setQueryData(key, snapshot.previous);
    },
    refresh: () => client.invalidateQueries({ queryKey: key }),
  };
}

export function useCreateSearchProfile() {
  const cache = useProfilesCache();
  return useMutation({
    mutationFn: async (input: SearchProfileInput) => (await getSearchProfileSource()).create(input),
    onSettled: cache.refresh,
  });
}

/** Edit, pause and resume; the list changes at once and rolls back on error. */
export function useUpdateSearchProfile() {
  const cache = useProfilesCache();
  return useMutation({
    mutationFn: async ({ id, update }: { id: string; update: SearchProfileUpdate }) =>
      (await getSearchProfileSource()).update(id, update),
    onMutate: ({ id, update }) =>
      cache.patch((list) =>
        list.map((profile) => (profile.id === id ? { ...profile, ...update } : profile)),
      ),
    onError: (_error, _variables, snapshot) => {
      cache.restore(snapshot);
    },
    onSettled: cache.refresh,
  });
}

export function useDeleteSearchProfile() {
  const cache = useProfilesCache();
  return useMutation({
    mutationFn: async (id: string) => (await getSearchProfileSource()).remove(id),
    onMutate: (id) => cache.patch((list) => list.filter((profile) => profile.id !== id)),
    onError: (_error, _id, snapshot) => {
      cache.restore(snapshot);
    },
    onSettled: cache.refresh,
  });
}
