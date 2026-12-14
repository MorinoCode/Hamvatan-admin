import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { approveListing, fetchListings, fetchListingsCursor, rejectListing } from '@/services/adminService'
import type {
  AdminListing,
  AdminListingFilters,
  ListingApprovePayload,
  ListingKind,
  ListingRejectPayload,
} from '@/types'

export const adminListingKeys = {
  list: (filters: AdminListingFilters) => ['admin', 'listings', filters] as const,
}

export function useAdminListings(filters: AdminListingFilters) {
  return useQuery({
    queryKey: adminListingKeys.list(filters),
    queryFn: () => fetchListings(filters),
    placeholderData: (previous) => previous,
  })
}

/** صف بازبینی آگهی‌های کاربر با keyset؛ ادامهٔ فهرست با cursor می‌آید. */
export function useAdminListingsCursor(filters: AdminListingFilters) {
  return useQuery({
    queryKey: adminListingKeys.list({ ...filters, mode: 'cursor' }),
    queryFn: () => fetchListingsCursor(filters),
    placeholderData: (previous) => previous,
  })
}

// هر تصمیم بازبینی، شمارنده‌های صف و فهرست‌های دیگر پنل را هم تازه می‌کند.
function useInvalidateListings() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useApproveListing() {
  const invalidate = useInvalidateListings()

  return useMutation({
    mutationFn: ({
      kind,
      id,
      payload,
    }: {
      kind: ListingKind
      id: AdminListing['id']
      payload?: ListingApprovePayload
    }) => approveListing(kind, id, payload),
    onSuccess: invalidate,
  })
}

export function useRejectListing() {
  const invalidate = useInvalidateListings()

  return useMutation({
    mutationFn: ({
      kind,
      id,
      payload,
    }: {
      kind: ListingKind
      id: AdminListing['id']
      payload: ListingRejectPayload
    }) => rejectListing(kind, id, payload),
    onSuccess: invalidate,
  })
}
