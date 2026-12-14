import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAdReport, fetchAuditCursor, fetchTeam, updateTeamMember } from '@/services/adminService'

export const adminOpsKeys = {
  team: (params: object) => ['admin', 'team', params] as const,
  auditFeed: (params: object) => ['admin', 'audit', 'cursor', params] as const,
  report: (params: object) => ['admin', 'report', params] as const,
}

export function useTeam(params: { limit?: number; offset?: number } = {}) {
  return useQuery({
    queryKey: adminOpsKeys.team(params),
    queryFn: () => fetchTeam(params),
    placeholderData: (previous) => previous,
  })
}

export function useUpdateTeamMember() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: { role?: string; status?: string; version: number }
    }) => updateTeamMember(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'team'] })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}

/** یک صفحهٔ keyset تاریخچه؛ cursor در URL نگه داشته می‌شود، پس total لازم نیست. */
export function useAuditPage(params: {
  entityType?: string
  entityId?: string
  limit?: number
  cursor?: string
}) {
  return useQuery({
    queryKey: adminOpsKeys.auditFeed(params),
    queryFn: () => fetchAuditCursor(params),
    placeholderData: (previous) => previous,
  })
}

export function useAdReport(params: { from?: string; to?: string; campaignId?: string }) {
  return useQuery({
    queryKey: adminOpsKeys.report(params),
    queryFn: () => fetchAdReport(params),
    placeholderData: (previous) => previous,
  })
}
