import { QueryClient } from '@tanstack/react-query'

// پنل مدیریت همیشه باید داده تازه نشان دهد؛ کش کوتاه و بدون retry سنگین.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15 * 1000,
      gcTime: 5 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 0,
    },
  },
})
