import { apiClient } from '@/services/apiClient'
import type {
  PushBroadcastPayload,
  PushBroadcastResponse,
  PushChannel,
  PushEventList,
  PushOverview,
} from '@/types'

export function fetchPushOverview(): Promise<PushOverview> {
  return apiClient.get<PushOverview>('/admin/push/overview')
}

export function fetchPushEvents(params: {
  channel?: PushChannel
  limit: number
  offset: number
}): Promise<PushEventList> {
  return apiClient.get<PushEventList>('/admin/push/events', { params })
}

export function sendPushBroadcast(payload: PushBroadcastPayload): Promise<PushBroadcastResponse> {
  return apiClient.post<PushBroadcastResponse>('/admin/push/broadcast', payload)
}
