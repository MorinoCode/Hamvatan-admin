import { useMutation, useQuery } from '@tanstack/react-query'
import {
  createCampaignReportLink,
  fetchAdAvailability,
  fetchAdRequestConflicts,
  fetchExpiringCampaigns,
  fetchPlacementCalendar,
  searchAdmin,
} from '@/services/adminService'
import type { AdminAdRequest, AdminCampaign } from '@/types'

// --- ظرفیت و تقویم ---------------------------------------------------------

export const opsKeys = {
  availability: (campaignId: string) => ['admin', 'ads', 'availability', campaignId] as const,
  calendar: (params: { from?: string; to?: string }) => ['admin', 'placements', 'calendar', params] as const,
  expiring: (days: number) => ['admin', 'campaigns', 'expiring', days] as const,
  conflicts: (id: string, days: number, startsAt: string) =>
    ['admin', 'ad-requests', 'conflicts', id, days, startsAt] as const,
  search: (q: string) => ['admin', 'search', q] as const,
}

export function useAdAvailability(campaignId: string | null) {
  return useQuery({
    queryKey: opsKeys.availability(campaignId ?? ''),
    queryFn: () => fetchAdAvailability(campaignId as string),
    enabled: Boolean(campaignId),
    staleTime: 30 * 1000,
  })
}

export function usePlacementCalendar(params: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: opsKeys.calendar(params),
    queryFn: () => fetchPlacementCalendar(params),
    staleTime: 60 * 1000,
  })
}

export function useExpiringCampaigns(days = 7) {
  return useQuery({
    queryKey: opsKeys.expiring(days),
    queryFn: () => fetchExpiringCampaigns(days),
    staleTime: 60 * 1000,
  })
}

export function useAdRequestConflicts(
  request: AdminAdRequest | null,
  params: { days: number; startsAt: string },
) {
  return useQuery({
    queryKey: opsKeys.conflicts(request?.id ?? '', params.days, params.startsAt),
    queryFn: () => fetchAdRequestConflicts(request?.id as string, params),
    enabled: Boolean(request?.id && request.placement),
    staleTime: 15 * 1000,
  })
}

export function useCampaignReportLink() {
  return useMutation({
    mutationFn: ({ id, days }: { id: AdminCampaign['id']; days?: number }) =>
      createCampaignReportLink(id, days),
  })
}

/** جست‌وجوی سراسری؛ فقط با عبارت حداقل دو نویسه اجرا می‌شود. */
export function useAdminSearch(query: string) {
  const q = query.trim()
  return useQuery({
    queryKey: opsKeys.search(q),
    queryFn: () => searchAdmin(q),
    enabled: q.length >= 2,
    staleTime: 30 * 1000,
  })
}
