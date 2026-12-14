import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createAdvertiser, fetchAdvertisers, updateAdvertiser } from '@/services/adminService'
import type { AdminAdvertiser, AdminAdvertiserPayload } from '@/types'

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

export function useCreateAdvertiser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: AdminAdvertiserPayload) => createAdvertiser(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}

export function useUpdateAdvertiser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminAdvertiser['id']; payload: Partial<AdminAdvertiserPayload> }) =>
      updateAdvertiser(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}
