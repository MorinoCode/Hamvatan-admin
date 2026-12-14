import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createBusiness,
  deleteBusiness,
  fetchBusinesses,
  fetchBusinessOptions,
  setBusinessPublished,
  updateBusiness,
  uploadBusinessLogo,
} from '@/services/adminService'
import type { AdminBusiness, AdminBusinessFilters, AdminBusinessPayload } from '@/types'

export const adminBusinessKeys = {
  list: (filters: AdminBusinessFilters) => ['admin', 'businesses', filters] as const,
  options: ['admin', 'business-options'] as const,
}

export function useAdminBusinesses(filters: AdminBusinessFilters) {
  return useQuery({
    queryKey: adminBusinessKeys.list(filters),
    queryFn: () => fetchBusinesses(filters),
    placeholderData: (previous) => previous,
  })
}

export function useBusinessOptions() {
  return useQuery({
    queryKey: adminBusinessKeys.options,
    queryFn: fetchBusinessOptions,
    staleTime: 5 * 60 * 1000,
  })
}

function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useCreateBusiness() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (payload: AdminBusinessPayload) => createBusiness(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateBusiness() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminBusiness['id']; payload: Partial<AdminBusinessPayload> }) =>
      updateBusiness(id, payload),
    onSuccess: invalidate,
  })
}

export function useSetBusinessPublished() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, isPublished }: { id: AdminBusiness['id']; isPublished: boolean }) =>
      setBusinessPublished(id, isPublished),
    onSuccess: invalidate,
  })
}

export function useDeleteBusiness() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (id: AdminBusiness['id']) => deleteBusiness(id),
    onSuccess: invalidate,
  })
}

// آپلود لوگو بخشی از ذخیره فرم نیست؛ فقط URL برمی‌گرداند و فرم آن را نگه می‌دارد.
export function useUploadBusinessLogo() {
  return useMutation({
    mutationFn: (file: File) => uploadBusinessLogo(file),
  })
}
