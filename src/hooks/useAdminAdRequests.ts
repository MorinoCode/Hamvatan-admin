import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  approveAdRequest,
  assignAdRequestFairly,
  bulkAdRequests,
  fetchAdRequestAssignees,
  fetchAdRequestCapacity,
  fetchAdRequests,
  fetchAdRequestsCursor,
  needsInfoAdRequest,
  rejectAdRequest,
  updateAdRequestContent,
  updateAdRequestMeta,
} from '@/services/adminService'
import type {
  AdminAdRequest,
  AdminAdRequestFilters,
  AdRequestContentPayload,
  ApproveAdRequestPayload,
} from '@/types'

export const adminAdRequestKeys = {
  /** پیشوند فهرست‌ها؛ برای invalidate همهٔ صفحه‌بندی‌ها/فیلترها. */
  requests: ['admin', 'ad-requests'] as const,
  list: (filters: AdminAdRequestFilters) => ['admin', 'ad-requests', filters] as const,
  // کلید مستقل از فهرست تا invalidate فهرست، فهرست مسئولان را بی‌دلیل دوباره نگیرد.
  assignees: ['admin', 'ad-request-assignees'] as const,
  // داخل پیشوند requests است؛ invalidate فهرست، نوار ظرفیت را هم تازه می‌کند.
  capacity: ['admin', 'ad-requests', 'capacity'] as const,
}

/** کلیدهای دیگر پنل که یک اقدام در صف روی آن‌ها اثر می‌گذارد. */
const AFFECTED = {
  ads: ['admin', 'ads'] as const,
  campaigns: ['admin', 'campaigns'] as const,
  placements: ['admin', 'placements'] as const,
  stats: ['admin', 'stats'] as const,
}

export function useAdminAdRequests(filters: AdminAdRequestFilters) {
  return useQuery({
    queryKey: adminAdRequestKeys.list(filters),
    queryFn: () => fetchAdRequests(filters),
    placeholderData: (previous) => previous,
  })
}

/** صف بازبینی با keyset؛ فیلترها (از جمله cursor) کلید کش را می‌سازند. */
export function useAdminAdRequestsCursor(filters: AdminAdRequestFilters) {
  return useQuery({
    queryKey: adminAdRequestKeys.list({ ...filters, mode: 'cursor' }),
    queryFn: () => fetchAdRequestsCursor(filters),
    placeholderData: (previous) => previous,
  })
}

/**
 * هر اقدام فقط کلیدهای متأثر خودش را تازه می‌کند.
 *
 * قبلاً invalidate با پیشوند `['admin']` انجام می‌شد و بعد از هر تأیید/رد،
 * داشبورد، فهرست آگهی‌ها، جایگاه‌ها و فهرست مسئولان هم بی‌دلیل دوباره گرفته
 * می‌شدند (چند درخواست اضافه بعد از هر کلیک). حالا هر mutation دقیقاً همان
 * چیزی را تازه می‌کند که تغییر کرده است.
 */
function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return (...queryKeys: (readonly unknown[])[]) => {
    for (const queryKey of queryKeys) void queryClient.invalidateQueries({ queryKey })
  }
}

export function useAdRequestCapacity() {
  return useQuery({
    queryKey: adminAdRequestKeys.capacity,
    queryFn: fetchAdRequestCapacity,
    staleTime: 30 * 1000,
  })
}

export function useApproveAdRequest() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminAdRequest['id']; payload?: ApproveAdRequestPayload }) =>
      approveAdRequest(id, payload),
    // تأیید یک آگهی/کمپین می‌سازد و ظرفیت جایگاه و آمار داشبورد را عوض می‌کند.
    onSuccess: () =>
      invalidate(
        adminAdRequestKeys.requests,
        AFFECTED.ads,
        AFFECTED.campaigns,
        AFFECTED.placements,
        AFFECTED.stats,
      ),
  })
}

export function useRejectAdRequest() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({
      id,
      note,
      reason,
      version,
    }: {
      id: AdminAdRequest['id']
      note: string | null
      reason?: string
      version?: number
    }) => rejectAdRequest(id, note, reason, version),
    onSuccess: () => invalidate(adminAdRequestKeys.requests),
  })
}

export function useNeedsInfoAdRequest() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: ({
      id,
      note,
      version,
    }: {
      id: AdminAdRequest['id']
      note: string
      version?: number
    }) => needsInfoAdRequest(id, note, version),
    onSuccess: () => invalidate(adminAdRequestKeys.requests),
  })
}

export function useUpdateAdRequestContent() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminAdRequest['id']; payload: AdRequestContentPayload }) =>
      updateAdRequestContent(id, payload),
    onSuccess: () => invalidate(adminAdRequestKeys.requests),
  })
}

export function useAdRequestAssignees() {
  return useQuery({ queryKey: adminAdRequestKeys.assignees, queryFn: fetchAdRequestAssignees })
}

/** تصمیم انتخاب مسئول سمت سرور و داخل تراکنش گرفته می‌شود. */
export function useAssignAdRequestFairly() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminAdRequest['id']; payload: { version: number } }) =>
      assignAdRequestFairly(id, payload),
    onSuccess: () => invalidate(adminAdRequestKeys.requests, adminAdRequestKeys.assignees),
  })
}

export function useUpdateAdRequestMeta() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: AdminAdRequest['id']
      payload: { assignedTo: string | null; internalNote: string; version: number }
    }) => updateAdRequestMeta(id, payload),
    onSuccess: () => invalidate(adminAdRequestKeys.requests, adminAdRequestKeys.assignees),
  })
}

export function useBulkAdRequests() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: bulkAdRequests,
    // اقدام گروهی می‌تواند تأیید کند؛ پس همان اثر تأیید را دارد.
    onSuccess: () =>
      invalidate(
        adminAdRequestKeys.requests,
        AFFECTED.ads,
        AFFECTED.campaigns,
        AFFECTED.placements,
        AFFECTED.stats,
      ),
  })
}
