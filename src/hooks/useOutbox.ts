import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchOutbox, retryOutboxNotification } from '@/services/adminService'

export const outboxKeys = {
  list: (params: object) => ['admin', 'outbox', params] as const,
}

/**
 * صف اعلان‌ها با شمارش کلی وضعیت‌ها.
 *
 * تا وقتی ردیفی در صف است هر ۱۵ ثانیه خودکار تازه می‌شود تا dispatcher که
 * هر ۱۵ ثانیه اجرا می‌شود در همان صفحه دیده شود؛ با صف خالی polling قطع است.
 */
export function useOutbox(params: {
  status?: string
  template?: string
  q?: string
  limit?: number
  offset?: number
}) {
  return useQuery({
    queryKey: outboxKeys.list(params),
    queryFn: () => fetchOutbox(params),
    placeholderData: (previous) => previous,
    refetchInterval: (query) => {
      const queued = query.state.data?.summary.counts.queued ?? 0
      return queued > 0 ? 15_000 : false
    },
  })
}

export function useRetryOutboxNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => retryOutboxNotification(id),
    onSuccess: () => {
      // فهرست و شمارش‌ها با هم تازه می‌شوند؛ کلید جزئی ندارد.
      queryClient.invalidateQueries({ queryKey: ['admin', 'outbox'] })
    },
  })
}
