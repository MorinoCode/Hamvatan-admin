import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createClassified,
  deleteClassified,
  fetchAdminClassifieds,
  fetchClassifiedOptions,
  updateClassified,
} from '@/services/adminService'
import type { AdminClassified, AdminClassifiedFilters, AdminClassifiedPayload } from '@/types'

export const adminClassifiedKeys = {
  list: (filters: AdminClassifiedFilters) => ['admin', 'classifieds', filters] as const,
  options: ['admin', 'classifieds-options'] as const,
}

export function useAdminClassifieds(filters: AdminClassifiedFilters) {
  return useQuery({
    queryKey: adminClassifiedKeys.list(filters),
    queryFn: () => fetchAdminClassifieds(filters),
    placeholderData: (previous) => previous,
  })
}

export function useClassifiedOptions() {
  return useQuery({
    queryKey: adminClassifiedKeys.options,
    queryFn: fetchClassifiedOptions,
    staleTime: 5 * 60 * 1000,
  })
}

function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useCreateClassified() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (payload: AdminClassifiedPayload) => createClassified(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateClassified() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: AdminClassified['id']
      payload: Partial<AdminClassifiedPayload>
    }) => updateClassified(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteClassified() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (id: AdminClassified['id']) => deleteClassified(id),
    onSuccess: invalidate,
  })
}
