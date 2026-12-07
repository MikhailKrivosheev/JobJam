'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { ApiError } from '@/shared/api/api-error';
import { SignedOutRedirect } from '@/shared/api/signed-out-redirect';
import { Toaster } from '@/shared/ui/toaster';
import { TooltipProvider } from '@/shared/ui/tooltip';

function isClientError(status: number): boolean {
  return status >= 400 && status < 500;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Client errors (401, 404, validation) will not change on a retry.
            retry: (failureCount, error) =>
              failureCount < 1 && !(error instanceof ApiError && isClientError(error.status)),
            refetchOnWindowFocus: false,
          },
          mutations: { retry: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        {children}
        <SignedOutRedirect />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
