import { useQuery } from '@tanstack/react-query'
import { fetchAdvertisers } from '@/services/adminService'

export const advertiserKeys = {
  list: (params: { limit?: number; offset?: number }) => ['admin', 'advertisers', params] as const,
}

export function useAdvertisers(params: { limit?: number; offset?: number } = {}) {
  return useQuery({
    queryKey: advertiserKeys.list(params),
    queryFn: () => fetchAdvertisers(params),
    placeholderData: (previous) => previous,
  })
}
