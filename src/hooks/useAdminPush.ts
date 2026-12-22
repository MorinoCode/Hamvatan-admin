import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchPushEvents, fetchPushOverview, sendPushBroadcast } from '@/services/pushService'
import type { PushBroadcastPayload, PushChannel } from '@/types'

export const adminPushKeys = {
  overview: ['admin', 'push', 'overview'] as const,
  events: (filters: { channel?: PushChannel; limit: number; offset: number }) =>
    ['admin', 'push', 'events', filters] as const,
}

export function usePushOverview() {
  return useQuery({
    queryKey: adminPushKeys.overview,
    queryFn: fetchPushOverview,
  })
}

export function usePushEvents(filters: { channel?: PushChannel; limit: number; offset: number }) {
  return useQuery({
    queryKey: adminPushKeys.events(filters),
    queryFn: () => fetchPushEvents(filters),
    placeholderData: (previous) => previous,
  })
}

export function useSendPushBroadcast() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: PushBroadcastPayload) => sendPushBroadcast(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'push'] }),
  })
}
