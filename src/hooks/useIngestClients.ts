import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createIngestClient, fetchIngestClients, updateIngestClient } from '@/services/adminService'
import type { IngestClient, IngestClientPatch } from '@/types'

export const ingestClientKeys = {
  list: ['admin', 'ingest-clients'] as const,
}

export function useIngestClients() {
  return useQuery({ queryKey: ingestClientKeys.list, queryFn: fetchIngestClients })
}

export function useCreateIngestClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { name: string; autoPublish: boolean }) => createIngestClient(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ingestClientKeys.list }),
  })
}

export function useUpdateIngestClient() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: IngestClient['id']; patch: IngestClientPatch }) =>
      updateIngestClient(id, patch),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ingestClientKeys.list }),
  })
}
