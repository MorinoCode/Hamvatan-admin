import { apiClient } from '@/services/apiClient'
import type {
  AdminListing,
  AdminListingCursorList,
  AdminListingFilters,
  AdminListingList,
  ContentReport,
  ContentReportFilters,
  ContentReportList,
  ContentReportResolvePayload,
  ListingApprovePayload,
  ListingKind,
  ListingRejectPayload,
} from '@/types'

// ---------- صف بازبینی آگهی‌های کاربر (متفرقه/کاری) ----------

export function fetchListings(filters: AdminListingFilters = {}): Promise<AdminListingList> {
  return apiClient.get<AdminListingList>('/admin/listings', { params: filters })
}

/** پیمایش keyset صف بازبینی آگهی‌های کاربر؛ بدون COUNT(*) و offset عمیق. */
export function fetchListingsCursor(
  filters: AdminListingFilters = {},
): Promise<AdminListingCursorList> {
  return apiClient.get<AdminListingCursorList>('/admin/listings', {
    params: { ...filters, mode: 'cursor' },
  })
}

/** تأیید، آگهی را همان لحظه در سایت منتشر می‌کند؛ مدت انتشار ۱ تا ۹۰ روز است. */
export function approveListing(
  kind: ListingKind,
  id: AdminListing['id'],
  payload: ListingApprovePayload = {},
): Promise<AdminListing> {
  return apiClient.post<AdminListing>(
    `/admin/listings/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/approve`,
    payload,
  )
}

/** رد آگهی با دلیل الزامی؛ آگهی منتشر نمی‌شود و به آگهی‌دهنده اطلاع می‌رسد. */
export function rejectListing(
  kind: ListingKind,
  id: AdminListing['id'],
  payload: ListingRejectPayload,
): Promise<AdminListing> {
  return apiClient.post<AdminListing>(
    `/admin/listings/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/reject`,
    payload,
  )
}

// ---------- گزارش تخلف محتوای عمومی ----------

export function fetchContentReports(
  filters: ContentReportFilters = {},
): Promise<ContentReportList> {
  return apiClient.get<ContentReportList>('/admin/content-reports', { params: filters })
}

/** برداشتن محتوا (soft) یا رد گزارش؛ تصمیم نهایی سمت سرور و در audit ثبت می‌شود. */
export function resolveContentReport(
  id: ContentReport['id'],
  payload: ContentReportResolvePayload,
): Promise<ContentReport> {
  return apiClient.post<ContentReport>(
    `/admin/content-reports/${encodeURIComponent(id)}/resolve`,
    payload,
  )
}
