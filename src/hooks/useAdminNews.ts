import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  approveNews,
  createNews,
  deleteNews,
  rejectNews,
  fetchAdminNews,
  fetchNewsOptions,
  updateNews,
} from '@/services/adminService'
import type { AdminNews, AdminNewsFilters, AdminNewsPayload } from '@/types'

export const adminNewsKeys = {
  list: (filters: AdminNewsFilters) => ['admin', 'news', filters] as const,
  options: ['admin', 'news-options'] as const,
}

export function useAdminNews(filters: AdminNewsFilters) {
  return useQuery({
    queryKey: adminNewsKeys.list(filters),
    queryFn: () => fetchAdminNews(filters),
    placeholderData: (previous) => previous,
  })
}

export function useNewsOptions() {
  return useQuery({
    queryKey: adminNewsKeys.options,
    queryFn: fetchNewsOptions,
    staleTime: 5 * 60 * 1000,
  })
}

function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useCreateNews() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (payload: AdminNewsPayload) => createNews(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateNews() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminNews['id']; payload: Partial<AdminNewsPayload> }) =>
      updateNews(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteNews() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (id: AdminNews['id']) => deleteNews(id),
    onSuccess: invalidate,
  })
}

/** صف بازبینی: تأیید و انتشار خبر ابزار خودکار (با گزینهٔ ارسال پوش). */
export function useApproveNews() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (
      arg: AdminNews['id'] | { id: AdminNews['id']; sendPush?: boolean; pushScope?: 'category' | 'urgent' },
    ) =>
      typeof arg === 'string'
        ? approveNews(arg)
        : approveNews(arg.id, { sendPush: arg.sendPush, pushScope: arg.pushScope }),
    onSuccess: invalidate,
  })
}

/** صف بازبینی: رد خبر با دلیل. */
export function useRejectNews() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, reason }: { id: AdminNews['id']; reason: string }) => rejectNews(id, reason),
    onSuccess: invalidate,
  })
}
