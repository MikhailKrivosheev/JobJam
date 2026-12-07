'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import { navigateSearch } from '@/shared/lib/history-url';
import {
  type ApplicationsUrlState,
  parseApplicationsState,
  writeApplicationsState,
} from './url-state';

const DETAILS_PARAM = 'application';
const idSchema = z.uuid();

/** View, search, source, sort and the open application live in the URL (shareable, Back works). */
export function useApplicationsUrl() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const current = useMemo(() => new URLSearchParams(searchParams.toString()), [searchParams]);
  const state = useMemo(() => parseApplicationsState(current), [current]);
  const openId = idSchema.safeParse(current.get(DETAILS_PARAM)).data ?? null;
  // Set when this page pushed the details entry: closing then goes Back instead of adding history.
  const pushedDetails = useRef(false);

  useEffect(() => {
    if (openId === null) pushedDetails.current = false;
  }, [openId]);

  const setState = useCallback(
    (next: ApplicationsUrlState, mode: 'push' | 'replace' = 'push') => {
      navigateSearch(pathname, writeApplicationsState(current, next), mode);
    },
    [current, pathname],
  );

  const detailsHref = useCallback(
    (id: string) => {
      const params = new URLSearchParams(current);
      params.set(DETAILS_PARAM, id);
      return `${pathname}?${params.toString()}`;
    },
    [current, pathname],
  );

  const openDetails = useCallback(
    (id: string) => {
      const params = new URLSearchParams(current);
      params.set(DETAILS_PARAM, id);
      navigateSearch(pathname, params, 'push');
      pushedDetails.current = true;
    },
    [current, pathname],
  );

  const closeDetails = useCallback(() => {
    if (pushedDetails.current) {
      pushedDetails.current = false;
      window.history.back();
      return;
    }
    const params = new URLSearchParams(current);
    params.delete(DETAILS_PARAM);
    navigateSearch(pathname, params, 'replace');
  }, [current, pathname]);

  return { state, setState, openId, detailsHref, openDetails, closeDetails };
}
