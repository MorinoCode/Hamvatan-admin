import { apiClient } from '@/services/apiClient'
import type {
  AdminAuditCursorPage,
  AdminSearchResponse,
  DashboardStats,
  FieldErrors,
  OutboxList,
  OutboxRetryResult,
  SearchGapReport,
  SearchScope,
  TeamList,
  TeamMember,
} from '@/types'

/** جست‌وجوی سراسری مشتری در درخواست‌ها، آگهی‌دهندگان، کمپین‌ها و آگهی‌ها. */
export function searchAdmin(q: string): Promise<AdminSearchResponse> {
  return apiClient.get<AdminSearchResponse>('/admin/search', { params: { q } })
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
