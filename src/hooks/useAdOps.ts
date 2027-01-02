import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCampaignReportLink,
  extendCampaign,
  fetchAdAvailability,
  fetchAdRequestConflicts,
  fetchExpiringCampaigns,
  searchAdmin,
} from '@/services/adminService'
import type { AdminAdRequest, AdminCampaign } from '@/types'

// --- ظرفیت، تمدید و جست‌وجو -------------------------------------------------

export interface AdAvailabilityRange {
  startsAt: string
  endsAt: string
  excludeAdId?: string
}

export const opsKeys = {
  availability: (range: AdAvailabilityRange | null) =>
    ['admin', 'ads', 'availability', range?.startsAt ?? '', range?.endsAt ?? '', range?.excludeAdId ?? ''] as const,
  expiring: (days: number) => ['admin', 'campaigns', 'expiring', days] as const,
  conflicts: (id: string, days: number, startsAt: string) =>
    ['admin', 'ad-requests', 'conflicts', id, days, startsAt] as const,
  search: (q: string) => ['admin', 'search', q] as const,
}

export function useAdAvailability(range: AdAvailabilityRange | null) {
  return useQuery({
    queryKey: opsKeys.availability(range),
    queryFn: () => fetchAdAvailability(range as AdAvailabilityRange),
    enabled: Boolean(range?.startsAt && range?.endsAt),
    staleTime: 30 * 1000,
  })
}

export function useExpiringCampaigns(days = 7) {
  return useQuery({
    queryKey: opsKeys.expiring(days),
    queryFn: () => fetchExpiringCampaigns(days),
    staleTime: 60 * 1000,
  })
}

export function useExtendCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, days, version }: { id: AdminCampaign['id']; days: number; version: number }) =>
      extendCampaign(id, days, version),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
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
