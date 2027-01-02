import { apiClient } from '@/services/apiClient'
import type {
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
  AdminNews,
  AdminNewsFilters,
  AdminNewsList,
  AdminNewsOptions,
  AdminNewsPayload,
  CreatedIngestClient,
  IngestClient,
  IngestClientList,
  IngestClientPatch,
  UploadedAdImage,
} from '@/types'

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
