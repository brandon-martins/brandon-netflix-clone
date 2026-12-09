import { QueryClient } from '@tanstack/react-query';

/** The shared TanStack Query client and its default caching rules. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});
