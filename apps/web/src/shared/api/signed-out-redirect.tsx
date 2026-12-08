'use client';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { ApiError } from './api-error';
import { useAfterSignOut } from './use-after-sign-out';

function isSignedOut(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'UNAUTHENTICATED';
}

/** A session that expired or was revoked elsewhere: any 401 from a query or mutation signs out. */
export function SignedOutRedirect() {
  const queryClient = useQueryClient();
  const afterSignOut = useAfterSignOut();
  const pathname = usePathname();
  // Several requests can fail with 401 at once; redirect once per page.
  const redirecting = useRef(false);

  useEffect(() => {
    redirecting.current = false;
  }, [pathname]);

  useEffect(() => {
    const handle = (error: unknown) => {
      if (redirecting.current || !isSignedOut(error)) return;
      redirecting.current = true;
      afterSignOut();
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') handle(event.action.error);
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') handle(event.action.error);
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [afterSignOut, queryClient]);

  return null;
}
