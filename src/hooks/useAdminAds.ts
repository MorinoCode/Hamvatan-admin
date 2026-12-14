import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createAd, deleteAd, fetchAds, restoreAd, updateAd, uploadAdImage } from '@/services/adminService'
import type { AdminAd, AdminAdFilters, AdminAdPayload } from '@/types'

export const adminAdKeys = {
  list: (filters: AdminAdFilters) => ['admin', 'ads', filters] as const,
}

export function useAdminAds(filters: AdminAdFilters) {
  return useQuery({
    queryKey: adminAdKeys.list(filters),
    queryFn: () => fetchAds(filters),
    placeholderData: (previous) => previous,
  })
}

// هر تغییر آگهی، آمار داشبورد و فهرست جایگاه‌ها را هم بی‌اعتبار می‌کند.
function useInvalidateAdminData() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useCreateAd() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (payload: AdminAdPayload) => createAd(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateAd() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: ({ id, payload }: { id: AdminAd['id']; payload: Partial<AdminAdPayload> & { version: number } }) =>
      updateAd(id, payload),
    onSuccess: invalidate,
  })
}

// آپلود فایل، بخشی از ذخیره آگهی نیست؛ فقط URL برمی‌گرداند و فرم آن را نگه می‌دارد.
export function useUploadAdImage() {
  return useMutation({
    mutationFn: (file: File) => uploadAdImage(file),
  })
}

export function useDeleteAd() {
  const invalidate = useInvalidateAdminData()

  return useMutation({
    mutationFn: (id: AdminAd['id']) => deleteAd(id),
    onSuccess: invalidate,
  })
}

export function useRestoreAd() {
  const invalidate = useInvalidateAdminData()
  return useMutation({
    mutationFn: (id: AdminAd['id']) => restoreAd(id),
    onSuccess: invalidate,
  })
}
