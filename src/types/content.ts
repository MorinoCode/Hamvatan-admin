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
  address?: string
  mapsUrl?: string
  openingHours?: string
  instagramUrl?: string
  telegramUrl?: string
  submissionStatus?: string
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
  address?: string | null
  mapsUrl?: string | null
  openingHours?: string | null
  instagramUrl?: string | null
  telegramUrl?: string | null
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
  contactPhone?: string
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
  contactPhone?: string | null
  applyUrl: string | null
  status: JobStatus
  publishedAt: string | null
  expiresAt: string | null
  sendPush?: boolean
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
  sendPush?: boolean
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
