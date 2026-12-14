import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCampaign,
  duplicateCampaign,
  extendCampaign,
  fetchCampaigns,
  updateCampaign,
} from '@/services/adminService'
import type { AdminCampaign, AdminCampaignPayload } from '@/types'

export interface CampaignQuery {
  advertiserId?: string
  status?: string
  limit?: number
  offset?: number
}

export const campaignKeys = {
  list: (params: CampaignQuery) => ['admin', 'campaigns', params] as const,
}

export function useCampaigns(params: CampaignQuery = {}) {
  return useQuery({
    queryKey: campaignKeys.list(params),
    queryFn: () => fetchCampaigns(params),
    placeholderData: (previous) => previous,
  })
}

export function useCreateCampaign() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: AdminCampaignPayload) => createCampaign(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: AdminCampaign['id']
      payload: Partial<Omit<AdminCampaignPayload, 'advertiserId'>> & { version: number }
    }) => updateCampaign(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export function useDuplicateCampaign() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: AdminCampaign['id']) => duplicateCampaign(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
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
