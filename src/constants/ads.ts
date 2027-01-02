import type { AdRequestStatus, AdState, AdType, CampaignStatus } from '@/types'

// قالب‌های تبلیغ؛ اسلاگ‌ها همان قرارداد API عمومی و سایت هستند.
export const AD_TYPE = {
  BANNER: 'banner',
  SPONSORED_CARD: 'sponsored-card',
  TEXT_LINK: 'text-link',
} as const

export const AD_TYPE_LABELS: Record<AdType, string> = {
  banner: 'بنر تصویری',
  'sponsored-card': 'کارت تبلیغاتی',
  'text-link': 'لینک متنی',
}

export const AD_TYPES: AdType[] = [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK]

export const AD_STATE_LABELS: Record<AdState, string> = {
  live: 'در حال نمایش',
  waiting: 'در انتظار ظرفیت',
  scheduled: 'زمان‌بندی‌شده',
  ended: 'پایان‌یافته',
  inactive: 'خاموش',
  paused: 'متوقف',
  draft: 'پیش‌نویس',
  archived: 'آرشیوشده',
}

export type BadgeTone = 'success' | 'warning' | 'danger' | 'muted' | 'info'

export const AD_STATE_TONE: Record<AdState, BadgeTone> = {
  live: 'success',
  waiting: 'warning',
  scheduled: 'info',
  ended: 'muted',
  inactive: 'danger',
  paused: 'warning',
  draft: 'muted',
  archived: 'muted',
}

export const AD_STATE_OPTIONS: Array<{ value: AdState; label: string }> = [
  { value: 'live', label: AD_STATE_LABELS.live },
  { value: 'waiting', label: AD_STATE_LABELS.waiting },
  { value: 'scheduled', label: AD_STATE_LABELS.scheduled },
  { value: 'ended', label: AD_STATE_LABELS.ended },
  { value: 'inactive', label: AD_STATE_LABELS.inactive },
  { value: 'paused', label: AD_STATE_LABELS.paused },
  { value: 'draft', label: AD_STATE_LABELS.draft },
  { value: 'archived', label: AD_STATE_LABELS.archived },
]

// وضعیت صف بازبینی؛ آگهی تا «تأییدشده» نشود در سایت دیده نمی‌شود.
export const AD_REQUEST_STATUS_LABELS: Record<AdRequestStatus, string> = {
  pending: 'در انتظار تأیید',
  needs_info: 'نیازمند اطلاعات',
  approved: 'تأییدشده',
  rejected: 'ردشده',
}

export const AD_REQUEST_STATUS_TONE: Record<AdRequestStatus, BadgeTone> = {
  pending: 'warning',
  needs_info: 'info',
  approved: 'success',
  rejected: 'danger',
}

export const AD_REQUEST_STATUS_OPTIONS: Array<{ value: AdRequestStatus; label: string }> = (
  ['pending', 'needs_info', 'approved', 'rejected'] as AdRequestStatus[]
).map((value) => ({ value, label: AD_REQUEST_STATUS_LABELS[value] }))

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  draft: 'پیش‌نویس',
  active: 'فعال',
  paused: 'متوقف',
  finished: 'پایان‌یافته',
  archived: 'بایگانی',
}

export const CAMPAIGN_STATUS_TONE: Record<CampaignStatus, BadgeTone> = {
  draft: 'muted',
  active: 'success',
  paused: 'warning',
  finished: 'muted',
  archived: 'muted',
}

export const CAMPAIGN_STATUS_OPTIONS = (
  Object.keys(CAMPAIGN_STATUS_LABELS) as CampaignStatus[]
).map((value) => ({ value, label: CAMPAIGN_STATUS_LABELS[value] }))

/**
 * قالب‌های پذیرفته‌شده هر جایگاه — آینه‌ی `frontend/src/constants/adPlacements.ts`.
 * `AdSlot` سایت آگهی با قالب ناسازگار را بی‌صدا نمایش نمی‌دهد؛ پنل قبل از ذخیره
 * هشدار می‌دهد تا کاربر بداند چرا آگهی‌اش دیده نمی‌شود. تعریف جایگاه‌های جدید
 * از دیتابیس می‌آید و این نقشه فقط برای جایگاه‌های شناخته‌شده است.
 */
export const AD_PLACEMENT_FORMATS: Record<string, AdType[]> = {
  'home-hero': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'news-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'news-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'article-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'article-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'jobs-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'jobs-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'job-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'job-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'classifieds-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'classifieds-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'news-infeed': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'classifieds-infeed': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'classified-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'classified-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'businesses-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'businesses-bottom': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'business-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'advertise-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'status-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
  'listing-status-top': [AD_TYPE.BANNER, AD_TYPE.SPONSORED_CARD, AD_TYPE.TEXT_LINK],
}

/**
 * هر جایگاه در کدام صفحه/بخش سایت استفاده می‌شود — فقط برای نمایش در پنل،
 * تا مدیر بداند تغییر جایگاه یک آگهی یعنی تغییر «کدام صفحه». مقدارها با
 * `<AdSlot placement>` در سایت هم‌خوان‌اند (scripts/check-placements.mjs).
 */
export const AD_PLACEMENT_PAGES: Record<string, string> = {
  'home-hero': 'صفحهٔ اصلی (بیلبورد)',
  'news-top': 'بالای صفحهٔ اخبار',
  'news-bottom': 'پایین صفحهٔ اخبار',
  'article-top': 'بالای صفحهٔ خبر',
  'article-bottom': 'پایین صفحهٔ خبر',
  'jobs-top': 'بالای صفحهٔ مشاغل',
  'jobs-bottom': 'پایین صفحهٔ مشاغل',
  'job-top': 'بالای صفحهٔ آگهی کاری',
  'job-bottom': 'پایین صفحهٔ آگهی کاری',
  'classifieds-top': 'بالای صفحهٔ آگهی‌ها',
  'classifieds-bottom': 'پایین صفحهٔ آگهی‌ها',
  'news-infeed': 'بین کارت‌های صفحهٔ اخبار',
  'classifieds-infeed': 'بین کارت‌های صفحهٔ آگهی‌ها',
  'classified-top': 'بالای صفحهٔ آگهی متفرقه',
  'classified-bottom': 'پایین صفحهٔ آگهی متفرقه',
  'businesses-top': 'بالای صفحهٔ کسب‌وکارها',
  'businesses-bottom': 'پایین صفحهٔ کسب‌وکارها',
  'business-top': 'بالای پروفایل کسب‌وکار',
  'advertise-top': 'بالای صفحهٔ درخواست تبلیغات',
  'status-top': 'بالای صفحهٔ وضعیت درخواست تبلیغ',
  'listing-status-top': 'بالای صفحهٔ وضعیت آگهی',
}

export function placementPagesLabel(code: string): string {
  return AD_PLACEMENT_PAGES[code] ?? 'نامشخص (جایگاه تازه)'
}

/** null یعنی برای این کد فرمت تعریف نشده و محدودیتی هم اعمال نمی‌شود. */
export function placementAccepts(code: string, type: AdType): boolean | null {
  const formats = AD_PLACEMENT_FORMATS[code]
  if (!formats) return null
  return formats.includes(type)
}

export function placementFormatsLabel(code: string): string {
  const formats = AD_PLACEMENT_FORMATS[code]
  if (!formats) return 'بدون محدودیت قالب'
  return formats.map((type) => AD_TYPE_LABELS[type]).join('، ')
}

export interface PlacementPageGroupDef {
  id: string
  label: string
  codes: readonly string[]
}

/**
 * دسته‌بندی و ترتیب نمایش جایگاه‌ها بر اساس صفحهٔ سایت؛ جایگاه‌های هر صفحه
 * دقیقاً کنار هم و از بالا به پایین صفحه مرتب می‌شوند.
 */
export const AD_PLACEMENT_PAGE_GROUPS: readonly PlacementPageGroupDef[] = [
  { id: 'home', label: 'صفحهٔ اصلی', codes: ['home-hero'] },
  {
    id: 'news',
    label: 'صفحهٔ اخبار',
    codes: ['news-top', 'news-infeed', 'news-bottom', 'article-top', 'article-bottom'],
  },
  { id: 'jobs', label: 'صفحهٔ کاریابی', codes: ['jobs-top', 'jobs-bottom', 'job-top', 'job-bottom'] },
  {
    id: 'classifieds',
    label: 'صفحهٔ آگهی‌های متفرقه',
    codes: ['classifieds-top', 'classifieds-infeed', 'classifieds-bottom', 'classified-top', 'classified-bottom'],
  },
  {
    id: 'businesses',
    label: 'صفحهٔ کسب‌وکارها',
    codes: ['businesses-top', 'businesses-bottom', 'business-top'],
  },
  {
    id: 'other',
    label: 'سایر صفحات',
    codes: ['advertise-top', 'status-top', 'listing-status-top'],
  },
]

const PLACEMENT_ORDER_MAP = new Map<string, number>(
  AD_PLACEMENT_PAGE_GROUPS.flatMap((group) => group.codes).map((code, index) => [code, index]),
)

export function sortPlacementsByPage<T extends { code: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const orderA = PLACEMENT_ORDER_MAP.get(a.code) ?? Number.MAX_SAFE_INTEGER
    const orderB = PLACEMENT_ORDER_MAP.get(b.code) ?? Number.MAX_SAFE_INTEGER
    if (orderA !== orderB) return orderA - orderB
    return a.code.localeCompare(b.code)
  })
}

export function groupPlacementsByPage<T extends { code: string }>(
  items: readonly T[],
): Array<{ id: string; label: string; items: T[] }> {
  const byCode = new Map(items.map((item) => [item.code, item]))
  const used = new Set<string>()
  const groups: Array<{ id: string; label: string; items: T[] }> = []

  for (const def of AD_PLACEMENT_PAGE_GROUPS) {
    const matched: T[] = []
    for (const code of def.codes) {
      const item = byCode.get(code)
      if (item) {
        matched.push(item)
        used.add(code)
      }
    }
    if (matched.length) groups.push({ id: def.id, label: def.label, items: matched })
  }

  const extras = items.filter((item) => !used.has(item.code))
  if (extras.length) {
    const otherGroup = groups.find((group) => group.id === 'other')
    if (otherGroup) otherGroup.items.push(...extras)
    else groups.push({ id: 'other', label: 'سایر صفحات', items: extras })
  }

  return groups
}
