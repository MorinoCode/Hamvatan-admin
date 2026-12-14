import { useQuery } from '@tanstack/react-query'
import { fetchDashboard } from '@/services/adminService'

export const dashboardKeys = {
  stats: ['admin', 'stats'] as const,
}

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.stats,
    queryFn: fetchDashboard,
    staleTime: 30 * 1000,
  })
}
