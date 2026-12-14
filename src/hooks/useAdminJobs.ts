import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createJob,
  deleteJob,
  fetchAdminJobs,
  fetchJobOptions,
  updateJob,
} from '@/services/adminService'
import type { AdminJob, AdminJobFilters, AdminJobPayload } from '@/types'

export const adminJobKeys = {
  list: (filters: AdminJobFilters) => ['admin', 'jobs', filters] as const,
  options: ['admin', 'job-options'] as const,
}

export function useAdminJobs(filters: AdminJobFilters) {
  return useQuery({
    queryKey: adminJobKeys.list(filters),
    queryFn: () => fetchAdminJobs(filters),
    placeholderData: (previous) => previous,
  })
}

export function useJobOptions() {
  return useQuery({
    queryKey: adminJobKeys.options,
    queryFn: fetchJobOptions,
    staleTime: 5 * 60 * 1000,
  })
}

function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useCreateJob() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (payload: AdminJobPayload) => createJob(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateJob() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminJob['id']; payload: Partial<AdminJobPayload> }) =>
      updateJob(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteJob() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (id: AdminJob['id']) => deleteJob(id),
    onSuccess: invalidate,
  })
}
