'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type PropsWithChildren } from 'react';

/** One query cache per signed-in shell, so it is dropped when the user signs out. */
export function QueryProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // Writes are never retried by themselves (spec: a retry is the photographer's action).
        defaultOptions: { queries: { retry: 1 }, mutations: { retry: false } },
      })
  );
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
