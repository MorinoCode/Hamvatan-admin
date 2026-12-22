import { env } from '@/config/env'
import { ApiError, apiClient } from '@/services/apiClient'
import type {
  AdAvailability,
  AdReportLink,
  AdRequestConflicts,
  AdminSearchResponse,
  PlacementCalendar,
  AdminAd,
  AdminAdFilters,
  AdminAdList,
  AdminAdPayload,
  AdminAdRequest,
  AdminAdRequestAssignees,
  AdRequestPlacementCapacityResponse,
  AdminAdRequestCursorList,
  AdminAdRequestFilters,
  AdminAdRequestList,
  AdRequestContentPayload,
  ApproveAdRequestPayload,
  AdminAdvertiser,
  AdminAdvertiserPayload,
  AdminBusiness,
  AdminBusinessFilters,
  AdminBusinessList,
  AdminBusinessOptions,
  AdminBusinessPayload,
  AdminClassified,
  AdminClassifiedFilters,
  AdminClassifiedList,
  AdminClassifiedOptions,
  AdminClassifiedPayload,
  AdminJob,
  AdminJobFilters,
  AdminJobList,
  AdminJobOptions,
  AdminJobPayload,
  AdminListing,
  AdminListingCursorList,
  AdminListingFilters,
  AdminListingList,
  AdminNews,
  AdminNewsFilters,
  AdminNewsList,
  AdminNewsOptions,
  AdminNewsPayload,
  CreatedIngestClient,
  IngestClient,
  IngestClientList,
  IngestClientPatch,
  AdminAdvertiserList,
  AdminAuditCursorPage,
  AdminCampaign,
  AdminCampaignList,
  AdminCampaignPayload,
  AdminPlacement,
  ContentReport,
  ContentReportFilters,
  ContentReportList,
  ContentReportResolvePayload,
  PlacementCapacityResponse,
  AdReport,
  DashboardStats,
  FieldErrors,
  ListingApprovePayload,
  ListingKind,
  ListingRejectPayload,
  OutboxList,
  OutboxRetryResult,
  SearchGapReport,
  SearchScope,
  TeamList,
  TeamMember,
  UploadedAdImage,
} from '@/types'

export interface SaveAdResult {
  ad: AdminAd
}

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
): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/reject`, {
    note,
    reason,
  })
}

export function needsInfoAdRequest(id: AdminAdRequest['id'], note: string): Promise<AdminAdRequest> {
  return apiClient.post<AdminAdRequest>(`/admin/ad-requests/${encodeURIComponent(id)}/needs-info`, { note })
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

/** پیش‌بینی ظرفیت روزانه هر جایگاه؛ از آزمون‌وخطای ۴۰۹ placement_full جلوگیری می‌کند. */
export function fetchPlacementCapacity(
  params: { from?: string; to?: string } = {},
): Promise<PlacementCapacityResponse> {
  return apiClient.get<PlacementCapacityResponse>('/admin/placements/capacity', { params })
}

export type PlacementPatch = {
  label?: string
  maxItems?: number
  isActive?: boolean
  basePrice?: number | null
}

export function updatePlacement(code: AdminPlacement['code'], patch: PlacementPatch): Promise<AdminPlacement> {
  return apiClient.patch<AdminPlacement>(`/admin/placements/${encodeURIComponent(code)}`, patch)
}

/** ظرفیت جایگاه‌ها در بازه کمپین؛ فرم «آگهی جدید» قبل از ذخیره هشدار می‌دهد. */
export function fetchAdAvailability(campaignId: string): Promise<AdAvailability> {
  return apiClient.get<AdAvailability>('/admin/ads/availability', { params: { campaignId } })
}

/** تقویم نوارهای کمپین هر جایگاه (پیش‌فرض ۳۰ روز از امروز). */
export function fetchPlacementCalendar(
  params: { from?: string; to?: string } = {},
): Promise<PlacementCalendar> {
  return apiClient.get<PlacementCalendar>('/admin/placements/calendar', { params })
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

/** جست‌وجوی سراسری مشتری در درخواست‌ها، آگهی‌دهندگان، کمپین‌ها و آگهی‌ها. */
export function searchAdmin(q: string): Promise<AdminSearchResponse> {
  return apiClient.get<AdminSearchResponse>('/admin/search', { params: { q } })
}

export function fetchAdvertisers(
  filters: { limit?: number; offset?: number } = {},
): Promise<AdminAdvertiserList> {
  return apiClient.get<AdminAdvertiserList>('/admin/advertisers', { params: filters })
}

export function createAdvertiser(payload: AdminAdvertiserPayload): Promise<AdminAdvertiser> {
  return apiClient.post<AdminAdvertiser>('/admin/advertisers', payload)
}

export function updateAdvertiser(
  id: AdminAdvertiser['id'],
  payload: Partial<AdminAdvertiserPayload>,
): Promise<AdminAdvertiser> {
  return apiClient.patch<AdminAdvertiser>(`/admin/advertisers/${encodeURIComponent(id)}`, payload)
}

export function fetchCampaigns(
  params: { advertiserId?: string; status?: string; limit?: number; offset?: number } = {},
): Promise<AdminCampaignList> {
  return apiClient.get<AdminCampaignList>('/admin/campaigns', { params })
}

export function createCampaign(payload: AdminCampaignPayload): Promise<AdminCampaign> {
  return apiClient.post<AdminCampaign>('/admin/campaigns', payload)
}

export function updateCampaign(
  id: AdminCampaign['id'],
  payload: Partial<Omit<AdminCampaignPayload, 'advertiserId'>> & { version: number },
): Promise<AdminCampaign> {
  return apiClient.patch<AdminCampaign>(`/admin/campaigns/${encodeURIComponent(id)}`, payload)
}

export function duplicateCampaign(id: AdminCampaign['id'], payload: { name?: string } = {}): Promise<AdminCampaign> {
  return apiClient.post<AdminCampaign>(`/admin/campaigns/${encodeURIComponent(id)}/duplicate`, payload)
}

export function extendCampaign(
  id: AdminCampaign['id'],
  days: number,
  version: number,
): Promise<AdminCampaign> {
  return apiClient.post<AdminCampaign>(`/admin/campaigns/${encodeURIComponent(id)}/extend`, { days, version })
}

export function fetchTeam(params: { limit?: number; offset?: number } = {}): Promise<TeamList> {
  return apiClient.get<TeamList>('/admin/team', { params })
}

export function updateTeamMember(
  id: string,
  payload: { role?: string; status?: string; version: number },
): Promise<TeamMember> {
  return apiClient.patch<TeamMember>(`/admin/team/${encodeURIComponent(id)}`, payload)
}

/** پیمایش keyset تاریخچه؛ cursor صفحه بعد را می‌دهد و total برنمی‌گردد. */
export function fetchAuditCursor(
  params: { entityType?: string; entityId?: string; limit?: number; cursor?: string } = {},
): Promise<AdminAuditCursorPage> {
  return apiClient.get<AdminAuditCursorPage>('/admin/audit', {
    params: { ...params, mode: 'cursor' },
  })
}

export function fetchAdReport(
  params: { from?: string; to?: string; campaignId?: string } = {},
): Promise<AdReport> {
  return apiClient.get<AdReport>('/admin/reports/ads', { params })
}

/** صف اعلان‌ها؛ سرور هیچ payload‌ای (توکن/لینک مدیریت) برنمی‌گرداند. */
export function fetchOutbox(
  params: {
    status?: string
    template?: string
    q?: string
    limit?: number
    offset?: number
  } = {},
): Promise<OutboxList> {
  return apiClient.get<OutboxList>('/admin/notifications', { params })
}

/** ارسال دوبارهٔ دستی؛ فقط ردیف ناموفق/ردشده؛ پاسخ وضعیت واقعی بعد از تلاش است. */
export function retryOutboxNotification(id: string): Promise<OutboxRetryResult> {
  return apiClient.post<OutboxRetryResult>(
    `/admin/notifications/${encodeURIComponent(id)}/retry`,
  )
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

// ---------- کسب‌وکارها ----------

export function fetchBusinesses(filters: AdminBusinessFilters = {}): Promise<AdminBusinessList> {
  return apiClient.get<AdminBusinessList>('/admin/businesses', { params: filters })
}

export function fetchBusinessOptions(): Promise<AdminBusinessOptions> {
  return apiClient.get<AdminBusinessOptions>('/admin/business-options')
}

export function createBusiness(payload: AdminBusinessPayload): Promise<AdminBusiness> {
  return apiClient.post<AdminBusiness>('/admin/businesses', payload)
}

/** فقط فیلدهای تغییرکرده فرستاده می‌شوند؛ سرور بقیه را از مقدار فعلی نگه می‌دارد. */
export function updateBusiness(
  id: AdminBusiness['id'],
  payload: Partial<AdminBusinessPayload>,
): Promise<AdminBusiness> {
  return apiClient.patch<AdminBusiness>(`/admin/businesses/${encodeURIComponent(id)}`, payload)
}

export function setBusinessPublished(
  id: AdminBusiness['id'],
  isPublished: boolean,
): Promise<AdminBusiness> {
  return apiClient.patch<AdminBusiness>(`/admin/businesses/${encodeURIComponent(id)}/publish`, {
    isPublished,
  })
}

export function deleteBusiness(id: AdminBusiness['id']): Promise<{ ok: boolean }> {
  return apiClient.delete<{ ok: boolean }>(`/admin/businesses/${encodeURIComponent(id)}`)
}

/** لوگو با همان pipeline آپلود تصویر آگهی ذخیره می‌شود؛ فقط مسیر عمومی جداست. */
export function uploadBusinessLogo(file: File): Promise<UploadedAdImage> {
  const body = new FormData()
  body.append('file', file)
  return apiClient.post<UploadedAdImage>('/admin/business-images', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  })
}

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

// ---------- اخبار ----------

export function fetchAdminNews(filters: AdminNewsFilters = {}): Promise<AdminNewsList> {
  return apiClient.get<AdminNewsList>('/admin/news', { params: filters })
}

export function fetchNewsOptions(): Promise<AdminNewsOptions> {
  return apiClient.get<AdminNewsOptions>('/admin/news-options')
}

/**
 * آپلود کاور خبر؛ همان pipeline تصویر آگهی (نوع/حجم/ابعاد در سرور دوباره
 * بررسی می‌شود) و URL هم‌مبدأ برمی‌گردد که در coverImageUrl ذخیره می‌شود.
 */
export function uploadNewsImage(file: File): Promise<UploadedAdImage> {
  const body = new FormData()
  body.append('file', file)
  return apiClient.post<UploadedAdImage>('/admin/news-images', body, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  })
}

export function createNews(payload: AdminNewsPayload): Promise<AdminNews> {
  return apiClient.post<AdminNews>('/admin/news', payload)
}

/** فقط فیلدهای تغییرکرده فرستاده می‌شوند؛ سرور بقیه را از مقدار فعلی نگه می‌دارد. */
export function updateNews(
  id: AdminNews['id'],
  payload: Partial<AdminNewsPayload>,
): Promise<AdminNews> {
  return apiClient.patch<AdminNews>(`/admin/news/${encodeURIComponent(id)}`, payload)
}

export function deleteNews(id: AdminNews['id']): Promise<{ ok: boolean }> {
  return apiClient.delete<{ ok: boolean }>(`/admin/news/${encodeURIComponent(id)}`)
}

/** صف بازبینی: انتشار خبر ابزار خودکار (با گزینهٔ اختیاری ارسال پوش). */
export function approveNews(
  id: AdminNews['id'],
  options?: { sendPush?: boolean; pushScope?: 'category' | 'urgent' },
): Promise<AdminNews> {
  const url = `/admin/news/${encodeURIComponent(id)}/approve`
  return options ? apiClient.post<AdminNews>(url, options) : apiClient.post<AdminNews>(url)
}

/** صف بازبینی: رد خبر با دلیل (ابزار فرستنده همین دلیل را می‌بیند). */
export function rejectNews(id: AdminNews['id'], reason: string): Promise<AdminNews> {
  return apiClient.post<AdminNews>(`/admin/news/${encodeURIComponent(id)}/reject`, { reason })
}

export function fetchIngestClients(): Promise<IngestClientList> {
  return apiClient.get<IngestClientList>('/admin/ingest-clients')
}

export function createIngestClient(payload: { name: string; autoPublish: boolean }): Promise<CreatedIngestClient> {
  return apiClient.post<CreatedIngestClient>('/admin/ingest-clients', payload)
}

export function updateIngestClient(id: IngestClient['id'], patch: IngestClientPatch): Promise<IngestClient> {
  return apiClient.patch<IngestClient>(`/admin/ingest-clients/${encodeURIComponent(id)}`, patch)
}

// ---------- آگهی‌های کاری ----------

export function fetchAdminJobs(filters: AdminJobFilters = {}): Promise<AdminJobList> {
  return apiClient.get<AdminJobList>('/admin/jobs', { params: filters })
}

export function fetchJobOptions(): Promise<AdminJobOptions> {
  return apiClient.get<AdminJobOptions>('/admin/jobs-options')
}

export function createJob(payload: AdminJobPayload): Promise<AdminJob> {
  return apiClient.post<AdminJob>('/admin/jobs', payload)
}

/** فقط فیلدهای تغییرکرده فرستاده می‌شوند؛ سرور بقیه را از مقدار فعلی نگه می‌دارد. */
export function updateJob(
  id: AdminJob['id'],
  payload: Partial<AdminJobPayload>,
): Promise<AdminJob> {
  return apiClient.patch<AdminJob>(`/admin/jobs/${encodeURIComponent(id)}`, payload)
}

export function deleteJob(id: AdminJob['id']): Promise<{ ok: boolean }> {
  return apiClient.delete<{ ok: boolean }>(`/admin/jobs/${encodeURIComponent(id)}`)
}

// ---------- آگهی‌های متفرقه ----------

export function fetchAdminClassifieds(
  filters: AdminClassifiedFilters = {},
): Promise<AdminClassifiedList> {
  return apiClient.get<AdminClassifiedList>('/admin/classifieds', { params: filters })
}

export function fetchClassifiedOptions(): Promise<AdminClassifiedOptions> {
  return apiClient.get<AdminClassifiedOptions>('/admin/classifieds-options')
}

export function createClassified(payload: AdminClassifiedPayload): Promise<AdminClassified> {
  return apiClient.post<AdminClassified>('/admin/classifieds', payload)
}

/** فقط فیلدهای تغییرکرده فرستاده می‌شوند؛ سرور بقیه را از مقدار فعلی نگه می‌دارد. */
export function updateClassified(
  id: AdminClassified['id'],
  payload: Partial<AdminClassifiedPayload>,
): Promise<AdminClassified> {
  return apiClient.patch<AdminClassified>(`/admin/classifieds/${encodeURIComponent(id)}`, payload)
}

export function deleteClassified(id: AdminClassified['id']): Promise<{ ok: boolean }> {
  return apiClient.delete<{ ok: boolean }>(`/admin/classifieds/${encodeURIComponent(id)}`)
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

export function fetchDashboard(): Promise<DashboardStats> {
  return apiClient.get<DashboardStats>('/admin/stats')
}

/** خطای فیلد از پاسخ سرور؛ برای نگاشت به همان ورودی فرم. */
export function fieldErrorsFrom(error: unknown): FieldErrors {
  return (error as { fields?: FieldErrors })?.fields ?? {}
}

// ---------- کیفیت جست‌وجوی عمومی ----------

/** گزارش «جست‌وجوی بینتیجه» برای اولویت‌بندی محتوا؛ فقط خواندنی است. */
export function fetchSearchGaps(params: {
  scope?: SearchScope | ''
  days: number
  limit?: number
}): Promise<SearchGapReport> {
  return apiClient.get<SearchGapReport>('/admin/search-gaps', {
    // دامنهٔ «همه» نباید به‌صورت scope= خالی فرستاده شود؛ اسکیمای سرور enum است.
    params: { days: params.days, limit: params.limit, scope: params.scope || undefined },
  })
}
