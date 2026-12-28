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
  version?: number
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
  version?: number
}

export interface ListingRejectPayload {
  note: string
  reason?: string
  version?: number
}

/** گزارش تخلف محتوای عمومی؛ یک ردیف برای هر محتوا با شمارندهٔ گزارش‌ها. */
export type ContentReportTargetType = 'classified' | 'job' | 'news' | 'business'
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
  openBusiness?: number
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
