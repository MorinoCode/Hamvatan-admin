import type { AdminPlacement } from './ads'

export interface DashboardStats {
  counts: {
    news: number
    /** خبرهای منتشرشده‌ای که هم تیتر و هم خلاصهٔ سوئدی دارند (پوشش ترجمه). */
    newsSwedish: number
    jobs: number
    classifieds: number
    liveAds: number
    advertisers: number
    activeCampaigns: number
  }
  events: {
    impressions30d: number
    clicks30d: number
    ctr: number
  }
  /** کارهای منتظر تصمیم؛ نسخه‌های قدیمی API این فیلد را ندارند. */
  attention?: AttentionCounts
  placements: AdminPlacement[]
}

export interface AttentionCounts {
  adRequests: number
  listings: number
  contentReports: number
  failedEmails: number
  /** خبرهای ابزار خودکار که منتظر تأیید/رد هستند. */
  pendingNews: number
}

// ---------- تیم، تاریخچه و گزارش ----------

export interface TeamList {
  items: TeamMember[]
  total: number
  limit: number
  offset: number
}

export interface TeamMember {
  id: string
  email: string
  displayName: string
  role: 'member' | 'moderator' | 'finance' | 'admin'
  status: 'active' | 'suspended'
  version: number
  twoFactorEnabled: boolean
  lastLoginAt: string | null
  createdAt: string
  openAssigned: number
  assignmentCapacity: number
  atCapacity: boolean
}

export interface AuditEntry {
  id: string
  action: string
  entityType: string
  entityId: string | null
  actor: { id: string; email: string; name: string } | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  ipAddress: string | null
  userAgent: string | null
  createdAt: string
}

/** یک صفحه‌ی keyset؛ بدون total و بدون offset. */
export interface AdminAuditCursorPage {
  items: AuditEntry[]
  limit: number
  hasMore: boolean
  nextCursor: string | null
}

export type OutboxStatus = 'queued' | 'sent' | 'skipped' | 'failed'

/** یک ردیف صف اعلان؛ payload عمداً از سرور نمی‌آید (توکن یک‌بارمصرف دارد). */
export interface OutboxNotification {
  id: string
  requestId: string | null
  recipient: string
  template: string
  status: OutboxStatus
  attempts: number
  lastError: string | null
  sentAt: string | null
  nextAttemptAt: string | null
  createdAt: string
  updatedAt: string
}

export interface OutboxSummary {
  counts: Record<OutboxStatus, number>
  oldestQueuedSeconds: number | null
  oldestFailedSeconds: number | null
}

export interface OutboxList {
  items: OutboxNotification[]
  total: number
  limit: number
  offset: number
  summary: OutboxSummary
  /** transport واقعی سرور؛ `log` یعنی ایمیل واقعی ارسال نمی‌شود. */
  delivery: { transport: string; maxAttempts: number }
}

export interface OutboxRetryResult {
  item: OutboxNotification
  dispatch: { claimed: number; sent: number; failed: number; skipped: number; retried: number }
  delivery: { transport: string; maxAttempts: number }
}

/** نتیجه جست‌وجوی سراسری مشتری در پنل. */
export interface AdminSearchResult {
  kind: 'request' | 'advertiser' | 'campaign' | 'ad'
  id: string
  label: string
  meta: string
  href: string
}

export interface AdminSearchResponse {
  query: string
  results: AdminSearchResult[]
}

export type PushChannel = 'all' | 'news' | 'job' | 'classified'

export interface PushOverview {
  config: {
    enabled: boolean
    webEnabled: boolean
    mobileEnabled: boolean
  }
  subscribers: {
    totalActive: number
    inactiveTotal: number
    byPlatform: {
      web: number
      android: number
      ios: number
    }
    byChannel: {
      news: number
      job: number
      classified: number
    }
  }
}

export interface PushEvent {
  id: string
  entityType: 'news' | 'job' | 'classified' | 'broadcast'
  entityId: string | null
  triggerKind: 'publish' | 'approve' | 'broadcast'
  channel: PushChannel
  categorySlug: string | null
  citySlug: string | null
  pushScope: 'category' | 'urgent' | 'all'
  title: string
  body: string
  targetUrl: string
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'skipped'
  targetCount: number
  sentCount: number
  failedCount: number
  lastError: string | null
  completedAt: string | null
  createdAt: string
}

export interface PushEventList {
  items: PushEvent[]
  total: number
  limit: number
  offset: number
}

export interface PushBroadcastPayload {
  title: string
  body: string
  channel: PushChannel
  categorySlug?: string | null
  targetUrl: string
}

export interface PushBroadcastResponse {
  event: { id: string; status: string } | null
  dispatch: {
    eventsProcessed: number
    totalSent: number
    totalFailed: number
    totalDeactivated: number
  }
}

// ---------- کیفیت جست‌وجوی عمومی (/admin/search-gaps) ----------

export type SearchScope = 'news' | 'jobs' | 'classifieds' | 'businesses'

export interface SearchGapCounts {
  searches: number
  zeroResults: number
  terms: number
  zeroRate: number
}

export interface SearchGapRow {
  scope: SearchScope
  /** دستهٔ فیلترشدهٔ همان جست‌وجو؛ `null` یعنی بدون فیلتر دسته. */
  category: string | null
  term: string
  searches: number
  zeroResults: number
  zeroRate: number
  lastSeenAt: string
}

export interface SearchGapReport {
  days: number
  scope: SearchScope | null
  totals: SearchGapCounts
  scopes: Array<{ scope: SearchScope } & SearchGapCounts>
  items: SearchGapRow[]
}

// ---------- ابزارهای دریافت خودکار خبر ----------

export interface IngestClient {
  id: string
  name: string
  /** چند نویسهٔ اول کلید، فقط برای تشخیص؛ کلید کامل هرگز دوباره نشان داده نمی‌شود. */
  keyPrefix: string
  isActive: boolean
  autoPublish: boolean
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
  pendingCount: number
  totalCount: number
}

export interface IngestClientList {
  items: IngestClient[]
}

export interface CreatedIngestClient {
  client: IngestClient
  /** کلید خام؛ فقط همین یک بار برمی‌گردد. */
  key: string
}

export interface IngestClientPatch {
  name?: string
  isActive?: boolean
  autoPublish?: boolean
}
