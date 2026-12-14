import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchContentReports, resolveContentReport } from '@/services/adminService'
import type { ContentReport, ContentReportFilters, ContentReportResolvePayload } from '@/types'

export const contentReportKeys = {
  list: (filters: ContentReportFilters) => ['admin', 'content-reports', filters] as const,
}

export function useContentReports(filters: ContentReportFilters) {
  return useQuery({
    queryKey: contentReportKeys.list(filters),
    queryFn: () => fetchContentReports(filters),
    placeholderData: (previous) => previous,
  })
}

/** تصمیم روی گزارش، شمارنده‌های صف و فهرست‌های مرتبط پنل را تازه می‌کند. */
export function useResolveContentReport() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: ContentReport['id']
      payload: ContentReportResolvePayload
    }) => resolveContentReport(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  })
}
