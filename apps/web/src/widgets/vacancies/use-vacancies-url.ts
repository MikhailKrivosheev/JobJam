'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { z } from 'zod';
import {
  parseVacancyFilters,
  type VacancyFilters,
  writeVacancyFilters,
} from '@/entities/vacancy/model/list-params';
import { navigateSearch } from '@/shared/lib/history-url';

const DETAILS_PARAM = 'vacancy';
const vacancyIdSchema = z.uuid();

/** Filters, search, tab, sort and the open vacancy all live in the URL (shareable, Back works). */
export function useVacanciesUrl() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const current = useMemo(() => new URLSearchParams(searchParams.toString()), [searchParams]);
  const filters = useMemo(() => parseVacancyFilters(current), [current]);
  // Only a well-formed id reaches the query key and the data source.
  const openId = vacancyIdSchema.safeParse(current.get(DETAILS_PARAM)).data ?? null;
  // Set when this page pushed the details entry: closing then goes Back instead of adding history.
  const pushedDetails = useRef(false);

  useEffect(() => {
    if (openId === null) pushedDetails.current = false;
  }, [openId]);

  const setFilters = useCallback(
    (next: VacancyFilters, mode: 'push' | 'replace' = 'push') => {
      navigateSearch(pathname, writeVacancyFilters(current, next), mode);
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

  return { filters, setFilters, openId, detailsHref, openDetails, closeDetails };
}
