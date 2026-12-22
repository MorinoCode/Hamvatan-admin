export interface AdminUser {
  id: string
  email: string
  displayName: string
  role: 'member' | 'moderator' | 'finance' | 'admin'
  emailVerified: boolean
  createdAt: string
  // فقط از /auth/me برمی‌گردند؛ برای «۲FA اجباری» و «تأیید مجدد» لازم‌اند.
  twoFactorEnabled?: boolean
  stepUpUntil?: string | null
}

export interface MeResponse {
  user: AdminUser | null
  /** سیاست واقعی سرور؛ همان مقداری که authGuard اعمال می‌کند. */
  security?: TwoFactorPolicy
}

export interface TwoFactorPolicy {
  twoFactorRequiredForStaff: boolean
}

export interface AuthResponse {
  user: AdminUser
}

export interface TwoFactorChallenge {
  requires2fa: true
  challengeToken: string
  expiresIn: number
}

export type LoginResponse = AuthResponse | TwoFactorChallenge

export interface LoginPayload {
  email: string
  password: string
}

export type FieldErrors = Record<string, string>

export type AdType = 'banner' | 'sponsored-card' | 'text-link'

export type AdState = 'live' | 'waiting' | 'scheduled' | 'ended' | 'inactive' | 'paused' | 'draft' | 'archived'

/** خروجی آپلود فایل تصویر؛ ابعاد واقعی از سرور می‌آید و در فرم پر می‌شود. */
export interface UploadedAdImage {
  url: string
  width: number
  height: number
  size: number
  mimeType: string
}

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'finished' | 'archived'

export interface AdCampaignSummary {
  id: string
  name: string
  status: CampaignStatus
  startsAt: string
  endsAt: string
  budgetTotal: number | null
  version: number
}

export interface AdAdvertiserSummary {
  id: string
  name: string
  websiteUrl: string
  contactEmail: string
}

export interface AdminAd {
  id: string
  type: AdType
  title: string
  description: string
  sponsor: string
  imageUrl: string
  imageWidth: number | null
  imageHeight: number | null
  /** لینک اختیاری است؛ آگهی بدون لینک هم قابل انتشار است. */
  targetUrl: string | null
  ctaLabel: string
  priority: number
  isActive: boolean
  state: AdState
  version: number
  deletedAt: string | null
  createdAt: string
  updatedAt: string
  campaign: AdCampaignSummary
  advertiser: AdAdvertiserSummary
  placements: string[]
  /** جایگاه‌هایی که در صف انتظارند و هنوز نمایش داده نمی‌شوند. */
  waitlistedPlacements: string[]
}

export interface AdminAdPayload {
  campaignId: string
  type: AdType
  title: string
  description: string
  sponsor: string
  imageUrl: string | null
  imageWidth: number | null
  imageHeight: number | null
  targetUrl: string | null
  ctaLabel: string
  priority: number
  isActive: boolean
  placementCodes: string[]
  /** جایگاه پر را به صف انتظار بسپار، نه اینکه خطا بدهد. */
  queue?: boolean
}

export interface AdminAdFilters {
  q?: string
  placement?: string
  state?: AdState
  limit?: number
  offset?: number
}

export interface AdminAdList {
  items: AdminAd[]
  total: number
  limit: number
  offset: number
}

/**
 * قاعدهٔ تصویر یک (جایگاه، قالب)؛ از API جایگاه‌ها می‌آید و همان قواعدی است که
 * سرور در تأیید/ذخیره اعمال می‌کند. هیچ نسبتی در کد پنل تکرار نمی‌شود.
 */
export interface PlacementImageRule {
  aspectRatio: number
  minWidth: number
  minHeight: number
  tolerance: number
}

export interface AdminPlacement {
  code: string
  label: string
  maxItems: number
  isActive: boolean
  liveAds: number
  totalAds: number
  /** قیمت پایه پیشنهادی هر دوره؛ null یعنی تعیین نشده. */
  basePrice: number | null
  /** آگهی‌های در صف انتظار این جایگاه. */
  waiting: number
  /** قواعد تصویر به تفکیک اسلاگ قالب (`banner`، `sponsored-card`). */
  imageRules: Record<string, PlacementImageRule>
}

/** ظرفیت جایگاه‌ها در بازه یک کمپین؛ برای هشدار فرم «آگهی جدید». */
export interface AdAvailability {
  campaignId: string
  startsAt: string
  endsAt: string
  placements: Array<{
    code: string
    label: string
    maxItems: number
    booked: number
    full: boolean
  }>
}

/** یک نوار کمپین روی تقویم جایگاه. */
export interface PlacementCalendarBar {
  campaignId: string
  creativeId: string
  name: string
  title: string
  advertiserName: string
  startsAt: string
  endsAt: string
}

export interface PlacementCalendar {
  from: string
  to: string
  days: number
  placements: Array<{
    code: string
    label: string
    maxItems: number
    bars: PlacementCalendarBar[]
  }>
}

// پیش‌بینی ظرفیت جایگاه برای روزهای آینده (تقویم روزانه).
export interface PlacementCapacityDay {
  date: string
  booked: number
  full: boolean
}

export interface PlacementCapacity {
  code: string
  label: string
  maxItems: number
  isActive: boolean
  peakBooked: number
  fullDays: number
  days: PlacementCapacityDay[]
}

export interface PlacementCapacityResponse {
  from: string
  to: string
  days: number
  placements: PlacementCapacity[]
}

// ---------- صف بازبینی آگهی‌های ثبت‌شده از سایت ----------

export type AdRequestStatus = 'pending' | 'needs_info' | 'approved' | 'rejected'

export interface AdminAdRequest {
  id: string
  status: AdRequestStatus
  advertiserName: string
  contactName: string
  contactEmail: string
  contactPhone: string
  message: string
  placement: string | null
  placementLabel: string | null
  type: AdType | null
  title: string
  description: string
  sponsor: string
  imageUrl: string
  imageWidth: number | null
  imageHeight: number | null
  targetUrl: string | null
  ctaLabel: string
  reviewNote: string
  rejectionReason: string
  internalNote: string
  publicToken: string
  assignedTo: string | null
  assignedToName: string
  duplicateOf: string | null
  placementMaxItems: number
  placementLiveAds: number
  version: number
  reviewedAt: string | null
  creativeId: string | null
  agreedAmount: number | null
  waitingHours: number
  overdue: boolean
  createdAt: string
}

/** یک ردیف نوار ظرفیت بالای صف درخواست‌ها. */
export interface AdRequestPlacementCapacity {
  code: string
  label: string
  maxItems: number
  /** ردیف‌های در انتظار تأیید همین جایگاه. */
  pending: number
  /** آگهی‌های فعال همین لحظه در این جایگاه. */
  live: number
  full: boolean
}

export interface AdRequestPlacementCapacityResponse {
  items: AdRequestPlacementCapacity[]
}

export interface AdminAdRequestFilters {
  q?: string
  status?: AdRequestStatus
  assigned?: 'me' | 'unassigned' | string
  duplicates?: 'only' | 'exclude'
  sort?: 'oldest' | 'newest'
  limit?: number
  offset?: number
  /** در حالت cursor، صفحهٔ بعد را همین مقدار تعیین می‌کند. */
  cursor?: string
  mode?: 'offset' | 'cursor'
}

export interface AdminAdRequestSummary {
  pending: number
  needsInfo: number
  duplicates: number
  overdue: number
  oldestOpenAgeSeconds: number | null
}

export interface AdminAdRequestList {
  items: AdminAdRequest[]
  total: number
  limit: number
  offset: number
  summary: AdminAdRequestSummary
}

/** یک صفحهٔ keyset از صف بازبینی؛ بدون total و بدون offset. */
export interface AdminAdRequestCursorList {
  items: AdminAdRequest[]
  limit: number
  hasMore: boolean
  nextCursor: string | null
  summary: AdminAdRequestSummary
}

// بار کاری تیم برای واگذاری؛ برای moderator هم قابل خواندن است.
export interface AdminAdRequestAssignee {
  id: string
  email: string
  displayName: string
  role: 'admin' | 'moderator'
  openAssigned: number
  capacity: number
  atCapacity: boolean
  remaining: number
}

export interface AdminAdRequestAssignees {
  capacity: number
  items: AdminAdRequestAssignee[]
}

export interface AdminAdvertiser {
  id: string
  name: string
  contactEmail: string
  websiteUrl: string
  campaignCount: number
  creativeCount: number
  createdAt: string
}

export interface AdminAdvertiserPayload {
  name: string
  contactEmail: string | null
  websiteUrl: string | null
}

export interface AdminAdvertiserList {
  items: AdminAdvertiser[]
  total: number
  limit: number
  offset: number
}

export interface AdminCampaign {
  id: string
  advertiserId: string
  advertiserName: string
  name: string
  status: CampaignStatus
  startsAt: string
  endsAt: string
  budgetTotal: number | null
  creativeCount: number
  activeCreativeCount: number
  version: number
  /** روزهای باقی‌مانده تا پایان؛ منفی یعنی تمام شده. */
  endsInDays: number | null
  createdAt: string
  updatedAt: string
}

export interface AdminCampaignPayload {
  advertiserId: string
  name: string
  status: CampaignStatus
  startsAt: string
  endsAt: string
  budgetTotal: number | null
}

export interface AdminCampaignList {
  items: AdminCampaign[]
  total: number
  limit: number
  offset: number
}

// ---------- دایرکتوری کسب‌وکارها ----------

export type BusinessState = 'published' | 'draft'

export interface AdminBusiness {
  id: string
  slug: string
  name: string
  tagline: string
  description: string
  categoryId: string
  categoryLabel: string
  cityId: string
  cityLabel: string
  contactEmail: string
  contactPhone: string
  websiteUrl: string
  logoUrl: string
  isPublished: boolean
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminBusinessPayload {
  name: string
  slug: string
  categoryId: string
  cityId: string | null
  tagline: string
  description: string
  contactEmail: string | null
  contactPhone: string | null
  websiteUrl: string | null
  logoUrl: string | null
  isPublished: boolean
}

export interface AdminBusinessFilters {
  q?: string
  category?: string
  state?: BusinessState
  limit?: number
  offset?: number
}

export interface AdminBusinessList {
  items: AdminBusiness[]
  total: number
  limit: number
  offset: number
}

export interface AdminBusinessOption {
  id: string
  slug: string
  name: string
}

export interface AdminBusinessOptions {
  categories: AdminBusinessOption[]
  cities: AdminBusinessOption[]
}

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

export interface ReportBucket {
  impressions: number
  clicks: number
  ctr: number
}

export interface AdReport {
  from: string
  to: string
  campaignId: string | null
  totals: ReportBucket
  series: Array<{ day: string; impressions: number; clicks: number }>
  campaigns: Array<
    ReportBucket & {
      id: string
      name: string
      advertiserName: string
      rejectedEvents: number
      suspicious: boolean
    }
  >
  placements: Array<ReportBucket & { code: string; label: string }>
  creatives: Array<
    ReportBucket & {
      id: string
      title: string
      type: AdType
      campaignId: string
      campaignName: string
    }
  >
  revenue: {
    total: number
    byPlacement: Array<{ code: string; label: string; deals: number; amount: number }>
  }
}

/** لینک گزارش قابل ارسال به آگهی‌دهنده (توکن فقط یک بار برمی‌گردد). */
export interface AdReportLink {
  token: string
  path: string
  days: number
  expiresAt: string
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

export interface AdRequestContentPayload {
  advertiserName: string
  contactName: string
  contactEmail: string
  contactPhone: string
  message: string
  placementCode: string
  type: AdType
  title: string
  description: string
  sponsor: string
  imageUrl: string | null
  imageWidth: number | null
  imageHeight: number | null
  targetUrl: string
  ctaLabel: string
  version: number
}

/** آگهی ثبت‌شده توسط کاربر؛ بازبینی متفرقه و کاری از یک صف مشترک انجام می‌شود. */
export type ListingKind = 'classified' | 'job'

export type ListingStatus = 'draft' | 'pending_review' | 'active' | 'paused' | 'expired' | 'rejected'

export interface AdminListing {
  id: string
  kind: ListingKind
  title: string
  description: string
  status: ListingStatus
  categoryLabel: string
  cityLabel: string
  contactName: string
  contactEmail: string
  contactPhone: string
  companyName: string
  employmentType: string
  priceAmount: number | null
  priceType: string
  salaryMin: number | null
  salaryMax: number | null
  imageUrl: string
  duplicate: boolean
  reviewNote: string
  rejectionReason: string
  reviewedAt: string | null
  publishedAt: string | null
  expiresAt: string | null
  createdAt: string
}

export interface AdminListingSummary {
  pending: number
  pendingClassified: number
  pendingJob: number
  duplicates: number
  oldestOpenAgeSeconds: number | null
}

export interface AdminListingFilters {
  kind?: ListingKind
  status?: ListingStatus
  q?: string
  sort?: 'oldest' | 'newest'
  limit?: number
  offset?: number
  /** در حالت cursor، صفحهٔ بعد را همین مقدار تعیین می‌کند. */
  cursor?: string
  mode?: 'offset' | 'cursor'
}

export interface AdminListingList {
  items: AdminListing[]
  total: number
  limit: number
  offset: number
  summary: AdminListingSummary
}

/** یک صفحهٔ keyset از صف بازبینی آگهی‌های کاربر؛ بدون total و offset. */
export interface AdminListingCursorList {
  items: AdminListing[]
  limit: number
  hasMore: boolean
  nextCursor: string | null
  summary: AdminListingSummary
}

export interface ListingApprovePayload {
  durationDays?: number
}

export interface ListingRejectPayload {
  note: string
  reason?: string
}

/** گزارش تخلف محتوای عمومی؛ یک ردیف برای هر محتوا با شمارندهٔ گزارش‌ها. */
export type ContentReportTargetType = 'classified' | 'job' | 'news'
export type ContentReportReason = 'scam' | 'spam' | 'copyright' | 'inappropriate' | 'other'
export type ContentReportStatus = 'open' | 'resolved' | 'dismissed'

export interface ContentReport {
  id: string
  targetType: ContentReportTargetType
  targetId: string
  targetSlug: string
  targetTitle: string
  targetUrl: string
  reason: ContentReportReason
  details: string
  reporterEmail: string
  status: ContentReportStatus
  actionTaken: 'none' | 'removed'
  reportCount: number
  resolutionNote: string
  resolvedAt: string | null
  resolvedByName: string
  firstReportedAt: string
  lastReportedAt: string
  waitingHours: number
  createdAt: string
}

export interface ContentReportSummary {
  open: number
  openClassified: number
  openJob: number
  openNews: number
  removed: number
  oldestOpenAgeSeconds: number | null
}

export interface ContentReportFilters {
  status?: ContentReportStatus
  targetType?: ContentReportTargetType
  q?: string
  limit?: number
  offset?: number
}

export interface ContentReportList {
  items: ContentReport[]
  total: number
  limit: number
  offset: number
  summary: ContentReportSummary
}

export interface ContentReportResolvePayload {
  action: 'remove' | 'dismiss'
  note?: string | null
}

export interface ApproveAdRequestPayload {
  startsAt?: string
  durationDays?: number
  replaceCreativeId?: string | null
  agreedAmount?: number | null
}

/** پیش‌بررسی تأیید: ظرفیت جایگاه و آگهی‌های اشغال‌کننده. */
export interface AdRequestConflicts {
  placement: { code: string; label: string } | null
  maxItems?: number
  booked?: number
  full: boolean
  basePrice?: number | null
  days: number
  conflicts: Array<{ id: string; title: string; campaignName: string; endsAt: string }>
}

// ---------- اخبار ----------

/** pending/rejected: صف بازبینی خبرهای ابزار دریافت خودکار. */
export type NewsStatus = 'draft' | 'pending' | 'published' | 'rejected' | 'archived'

/** اطلاعات خبرِ ابزار دریافت خودکار (فرستنده و اصل خبر، برای بازبینی ترجمه). */
export interface AdminNewsIngest {
  clientName: string | null
  externalId: string
  sourceName: string | null
  originalLanguage: string | null
  originalTitle: string | null
  originalPublishedAt: string | null
  imageCredit: string | null
}

/** همان ردیف news_articles که صفحه /news از ویو published_news می‌خواند. */
export interface AdminNews {
  id: string
  slug: string
  title: string
  summary: string
  /** نسخهٔ سوئدی اختیاری (سئوی محلی)؛ خالی یعنی خبر فقط فارسی است. */
  titleSv: string
  excerptSv: string
  /** متن کامل سوئدی؛ بدون آن خبر نیمه‌ترجمه است و /sv ساخته نمی‌شود. */
  bodySv: string
  /** تصویر منتخب خبر (URL هم‌مبدأ آپلود یا http(s))؛ null یعنی بدون کاور. */
  coverImageUrl: string | null
  /** متن جانشین کاور؛ با بودن کاور سرور آن را الزامی می‌کند. */
  imageAlt: string | null
  body: string
  categorySlug: string
  categoryLabel: string
  sourceSlug: string | null
  sourceLabel: string
  sourceUrl: string
  readingTime: number | null
  status: NewsStatus
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  /** فقط برای خبر ابزار خودکار پر است. */
  ingest?: AdminNewsIngest | null
  /** دلیل رد در صف بازبینی. */
  reviewNote?: string | null
  reviewedAt?: string | null
}

export interface AdminNewsPayload {
  title: string
  slug: string
  categorySlug: string
  sourceSlug: string | null
  sourceUrl: string | null
  summary: string
  titleSv: string | null
  excerptSv: string | null
  bodySv: string | null
  coverImageUrl: string | null
  imageAlt: string | null
  body: string
  readingTime: number | null
  status: NewsStatus
  publishedAt: string | null
  sendPush?: boolean
  pushScope?: 'category' | 'urgent'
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

export interface AdminNewsFilters {
  q?: string
  category?: string
  status?: NewsStatus
  /** `yes` = ترجمهٔ کامل سوئدی دارد، `no` = هنوز ندارد (همان قاعدهٔ سایت). */
  swedish?: 'yes' | 'no'
  limit?: number
  offset?: number
}

export interface AdminNewsList {
  items: AdminNews[]
  total: number
  limit: number
  offset: number
}

export interface AdminNewsOption {
  slug: string
  label: string
}

export interface AdminNewsOptions {
  categories: AdminNewsOption[]
  sources: AdminNewsOption[]
}

// ---------- آگهی‌های کاری ----------

export type JobStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'paused'
  | 'expired'
  | 'rejected'

export type JobEmploymentType =
  | 'full-time'
  | 'part-time'
  | 'remote'
  | 'internship'
  | 'temporary'

export type JobSalaryPeriod = 'hour' | 'month' | 'year' | 'total'

/** همان ردیف job_ads که صفحه /jobs از ویو active_job_ads می‌خواند. */
export interface AdminJob {
  id: string
  slug: string
  title: string
  description: string
  categorySlug: string
  categoryLabel: string
  citySlug: string | null
  cityLabel: string
  employmentType: JobEmploymentType
  companyName: string
  isRemote: boolean
  salaryMin: number | null
  salaryMax: number | null
  salaryCurrency: string
  salaryPeriod: JobSalaryPeriod | null
  contactEmail: string
  applyUrl: string
  status: JobStatus
  publishedAt: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminJobPayload {
  title: string
  slug: string
  categorySlug: string
  citySlug: string | null
  employmentType: JobEmploymentType
  companyName: string
  description: string
  isRemote: boolean
  salaryMin: number | null
  salaryMax: number | null
  salaryCurrency: string
  salaryPeriod: JobSalaryPeriod | null
  contactEmail: string | null
  applyUrl: string | null
  status: JobStatus
  publishedAt: string | null
  expiresAt: string | null
}

export interface AdminJobFilters {
  q?: string
  category?: string
  status?: JobStatus
  limit?: number
  offset?: number
}

export interface AdminJobList {
  items: AdminJob[]
  total: number
  limit: number
  offset: number
}

export interface AdminJobOption {
  slug: string
  label: string
}

export interface AdminJobOptions {
  categories: AdminJobOption[]
  cities: AdminJobOption[]
}

// ---------- آگهی‌های متفرقه ----------

export type ClassifiedStatus = JobStatus

export type ClassifiedPriceType = 'fixed' | 'negotiable' | 'free' | 'per_month'

/** همان ردیف classified_ads که صفحه /classifieds از ویو active_classified_ads می‌خواند. */
export interface AdminClassified {
  id: string
  slug: string
  title: string
  description: string
  categorySlug: string
  categoryLabel: string
  citySlug: string | null
  cityLabel: string
  priceType: ClassifiedPriceType
  priceAmount: number | null
  currency: string
  contactName: string
  contactEmail: string
  contactPhone: string
  status: ClassifiedStatus
  publishedAt: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminClassifiedPayload {
  title: string
  slug: string
  categorySlug: string
  citySlug: string | null
  description: string
  priceType: ClassifiedPriceType
  priceAmount: number | null
  currency: string
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  status: ClassifiedStatus
  publishedAt: string | null
  expiresAt: string | null
}

export interface AdminClassifiedFilters {
  q?: string
  category?: string
  status?: ClassifiedStatus
  limit?: number
  offset?: number
}

export interface AdminClassifiedList {
  items: AdminClassified[]
  total: number
  limit: number
  offset: number
}

export interface AdminClassifiedOptions {
  categories: AdminJobOption[]
  cities: AdminJobOption[]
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
