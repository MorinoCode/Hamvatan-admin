import { env } from '@/config/env'
import { ApiError, apiClient } from '@/services/apiClient'
import type {
  AdAvailability,
  AdReport,
  AdReportLink,
  AdRequestConflicts,
  AdRequestContentPayload,
  AdRequestPlacementCapacityResponse,
  AdminAd,
  AdminAdFilters,
  AdminAdList,
  AdminAdPayload,
  AdminAdRequest,
  AdminAdRequestAssignees,
  AdminAdRequestCursorList,
  AdminAdRequestFilters,
  AdminAdRequestList,
  AdminAdvertiserList,
  AdminCampaign,
  AdminPlacement,
  ApproveAdRequestPayload,
  UploadedAdImage,
} from '@/types'

export function fetchAds(filters: AdminAdFilters = {}): Promise<AdminAdList> {
  return apiClient.get<AdminAdList>('/admin/ads', { params: filters })
}

export function createAd(payload: AdminAdPayload): Promise<AdminAd> {
  return apiClient.post<AdminAd>('/admin/ads', payload)
}

/** فقط فیلدهای تغییرکرده فرستاده می‌شوند؛ سرور بقیه را از مقدار فعلی نگه می‌دارد. */
export function updateAd(
  id: AdminAd['id'],
  payload: Partial<AdminAdPayload> & { version: number },
): Promise<AdminAd> {
  return apiClient.patch<AdminAd>(`/admin/ads/${encodeURIComponent(id)}`, payload)
}

export function deleteAd(id: AdminAd['id']): Promise<{ ok: boolean }> {
  return apiClient.delete<{ ok: boolean }>(`/admin/ads/${encodeURIComponent(id)}`)
}

export function restoreAd(id: AdminAd['id']): Promise<AdminAd> {
  return apiClient.post<AdminAd>(`/admin/ads/${encodeURIComponent(id)}/restore`)
}

/**
 * آپلود فایل تصویر آگهی؛ سرور نوع/حجم/ابعاد را دوباره بررسی می‌کند و URL
 * هم‌مبدأ برمی‌گرداند. همان URL در فیلد imageUrl ذخیره می‌شود، بنابراین مسیر
 * وارد کردن نشانی دستی دست‌نخورده می‌ماند.
 */
export function uploadAdImage(file: File): Promise<UploadedAdImage> {
  const body = new FormData()
  body.append('file', file)
  return apiClient.post<UploadedAdImage>('/admin/ad-images', body, {
    // بدون این هدر، مقدار پیش‌فرض JSON کلاینت FormData را به JSON تبدیل می‌کند.
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  })
}

// ---------- درخواست‌های تبلیغات (بازبینی) ----------

export function fetchAdRequestCapacity(): Promise<AdRequestPlacementCapacityResponse> {
  return apiClient.get<AdRequestPlacementCapacityResponse>('/admin/ad-requests/capacity')
}

export function fetchAdRequests(
  filters: AdminAdRequestFilters = {},
): Promise<AdminAdRequestList> {
  return apiClient.get<AdminAdRequestList>('/admin/ad-requests', { params: filters })
}

/** پیمایش keyset صف درخواست‌ها؛ total ندارد و ادامه با nextCursor می‌آید. */
export function fetchAdRequestsCursor(
  filters: AdminAdRequestFilters = {},
): Promise<AdminAdRequestCursorList> {
  return apiClient.get<AdminAdRequestCursorList>('/admin/ad-requests', {
    params: { ...filters, mode: 'cursor' },
  })
}

/** تأیید، آگهی‌دهنده/کمپین/کریتیو را می‌سازد و آگهی همان لحظه منتشر می‌شود. */
export function approveAdRequest(
  id: AdminAdRequest['id'],
  payload: ApproveAdRequestPayload = {},
): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/approve`, payload)
}

/** رد شدن هیچ آگهی‌ای نمی‌سازد؛ یادداشت دلیل اختیاری است. */
export function rejectAdRequest(
  id: AdminAdRequest['id'],
  note: string | null,
  reason?: string,
  version?: number,
): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/reject`, {
    note,
    reason,
    ...(version !== undefined ? { version } : {}),
  })
}

export function needsInfoAdRequest(
  id: AdminAdRequest['id'],
  note: string,
  version?: number,
): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/needs-info`, {
    note,
    ...(version !== undefined ? { version } : {}),
  })
}

export function updateAdRequestContent(
  id: AdminAdRequest['id'],
  payload: AdRequestContentPayload,
): Promise<AdminAdRequest> {
  return apiClient.patch<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/content`, payload)
}

export function updateAdRequestMeta(
  id: AdminAdRequest['id'],
  payload: { assignedTo: string | null; internalNote: string; version: number },
): Promise<AdminAdRequest> {
  return apiClient.patch<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/meta`, payload)
}

/** بار کاری اعضای فعال تیم + ظرفیت هر نفر؛ مبنای نمایش و واگذاری عادلانه. */
export function fetchAdRequestAssignees(): Promise<AdminAdRequestAssignees> {
  return apiClient.get<AdminAdRequestAssignees>('/admin/ad-requests/assignees')
}

/** انتخاب کم‌بارترین عضو با ظرفیت باقی‌مانده؛ تصمیم نهایی سمت سرور است. */
export function assignAdRequestFairly(
  id: AdminAdRequest['id'],
  payload: { version: number },
): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/assign-fair`, payload)
}

export type BulkAction = 'approve' | 'reject' | 'needs_info'

export function bulkAdRequests(payload: {
  ids: string[]
  action: BulkAction
  note?: string
  reason?: string
  durationDays?: number
}): Promise<{ succeeded: number; failed: number; results: Array<{ id: string; ok: boolean; message?: string }> }> {
  return apiClient.post('/admin/ad-requests/bulk', payload)
}

export function fetchPlacements(): Promise<AdminPlacement[]> {
  return apiClient.get<AdminPlacement[]>('/admin/placements')
}

export type PlacementPatch = {
  label?: string
  maxItems?: number
  isActive?: boolean
  basePrice?: number | null
  monthlyPrice?: number | null
}

export function updatePlacement(code: AdminPlacement['code'], patch: PlacementPatch): Promise<AdminPlacement> {
  return apiClient.patch<AdminPlacement>(`/admin/placements/${encodeURIComponent(code)}`, patch)
}

/** ظرفیت جایگاه‌ها در بازهٔ انتخابی؛ فرم تبلیغ قبل از ذخیره هشدار می‌دهد. */
export function fetchAdAvailability(params: {
  startsAt: string
  endsAt: string
  excludeAdId?: string
}): Promise<AdAvailability> {
  return apiClient.get<AdAvailability>('/admin/ads/availability', { params })
}

/** کمپین‌های فعالی که تا چند روز آینده تمام می‌شوند. */
export function fetchExpiringCampaigns(days = 7): Promise<{ days: number; items: AdminCampaign[] }> {
  return apiClient.get('/admin/campaigns/expiring', { params: { days } })
}

/** لینک گزارش قابل ارسال؛ توکن فقط در همین پاسخ برمی‌گردد. */
export function createCampaignReportLink(
  id: AdminCampaign['id'],
  days = 30,
): Promise<AdReportLink> {
  return apiClient.post<AdReportLink>(`/admin/campaigns/${encodeURIComponent(id)}/report-link`, { days })
}

/** آدرس کامل برای کپی/ارسال به آگهی‌دهنده. */
export function absoluteApiUrl(path: string): string {
  // وقتی پایهٔ API نسبی است (پیش‌فرض «/api»)، همان مبدأ صفحه ملاک است؛
  // وگرنه new URL با مبدأ خالی استثنا می‌دهد و لینک گزارش ساخته نمی‌شود.
  const origin = env.apiBaseUrl.replace(/\/api\/?$/, '') || window.location.origin
  return new URL(path, origin).toString()
}

/** پیش‌بررسی تأیید درخواست: ظرفیت و آگهی‌های اشغال‌کننده جایگاه. */
export function fetchAdRequestConflicts(
  id: AdminAdRequest['id'],
  params: { days?: number; startsAt?: string } = {},
): Promise<AdRequestConflicts> {
  return apiClient.get<AdRequestConflicts>(
    `/admin/ad-requests/${encodeURIComponent(id)}/conflicts`,
    { params },
  )
}

export function fetchAdvertisers(
  filters: { limit?: number; offset?: number } = {},
): Promise<AdminAdvertiserList> {
  return apiClient.get<AdminAdvertiserList>('/admin/advertisers', { params: filters })
}

export function extendCampaign(
  id: AdminCampaign['id'],
  days: number,
  version: number,
): Promise<AdminCampaign> {
  return apiClient.post<AdminCampaign>(`/admin/campaigns/${encodeURIComponent(id)}/extend`, { days, version })
}

export function fetchAdReport(
  params: { from?: string; to?: string; campaignId?: string } = {},
): Promise<AdReport> {
  return apiClient.get<AdReport>('/admin/reports/ads', { params })
}

export function adReportCsvPath(params: { from?: string; to?: string; campaignId?: string } = {}): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value)
  return `/admin/reports/ads/export.csv?${query.toString()}`
}

/** دانلود CSV با کوکی نشست؛ اگر پنجره‌ی تأیید منقضی باشد خطای step_up_required می‌دهد. */
export async function downloadAdReportCsv(
  params: { from?: string; to?: string; campaignId?: string } = {},
): Promise<Blob> {
  try {
    return await apiClient.get<Blob>(adReportCsvPath(params), { responseType: 'blob' })
  } catch (error) {
    // پاسخ خطا با responseType=blob هم Blob می‌شود؛ برای دیدن code باید متنش را خواند.
    const response = (error as { response?: { status?: number; data?: unknown } })?.response
    const data = response?.data
    if (typeof Blob !== 'undefined' && data instanceof Blob) {
      try {
        const payload = JSON.parse(await data.text()) as { message?: string; code?: string }
        throw new ApiError(payload.message ?? 'دریافت CSV ممکن نشد', {
          status: response?.status,
          code: payload.code,
        })
      } catch (parseError) {
        if (parseError instanceof ApiError) throw parseError
      }
    }
    throw error
  }
}
