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
  advertiserName: string
  startsAt: string
  endsAt: string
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
  /** قیمت هفتگی جایگاه (کرون)؛ null یعنی تعیین نشده (توافقی). */
  basePrice: number | null
  /** قیمت ماهانه جایگاه (کرون)؛ null یعنی تعیین نشده (توافقی). */
  monthlyPrice?: number | null
  /** آگهی‌های در صف انتظار این جایگاه. */
  waiting: number
  /** قواعد تصویر به تفکیک اسلاگ قالب (`banner`، `sponsored-card`). */
  imageRules: Record<string, PlacementImageRule>
}

/** ظرفیت جایگاه‌ها در بازهٔ انتخابی؛ برای هشدار فرم تبلیغ. */
export interface AdAvailability {
  campaignId: string | null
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
