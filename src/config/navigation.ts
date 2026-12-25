import { ROUTES } from '@/config/routes'

export interface NavItem {
  to: string
  label: string
  description: string
}

export interface NavGroup {
  id: string
  label: string
  description: string
  /** بخش‌های کم‌استفاده؛ در منو پایین و جدا نشان داده می‌شوند. */
  advanced?: boolean
  items: NavItem[]
}

// دسترسی هر آیتم از `config/access` می‌آید (تابع خالص و تست‌شده)؛ این‌جا فقط داده و گروه‌بندی است.

export const DASHBOARD_NAV_ITEM: NavItem = {
  to: ROUTES.dashboard,
  label: 'داشبورد',
  description: 'نمای کلی وضعیت',
}

// هر گروه یک «بخش» منوی کنار است و آیتم‌هایش تب‌های بالای صفحهٔ همان بخش‌اند
// (SectionTabs). مسیرها همان قبلی‌اند تا لینک‌ها و دسترسی‌ها دست نخورند.
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'review',
    label: 'بررسی و تأیید',
    description: 'چیزهایی که منتظر تصمیم شماست',
    items: [
      { to: ROUTES.adRequests, label: 'درخواست‌های تبلیغ', description: 'تبلیغ‌هایی که مشتری از سایت فرستاده' },
      { to: ROUTES.listings, label: 'آگهی‌های کاربران', description: 'آگهی کاری و متفرقهٔ تازه، قبل از انتشار' },
      { to: ROUTES.contentReports, label: 'گزارش‌های تخلف', description: 'خبر یا آگهی‌ای که کاربران گزارش کرده‌اند' },
      { to: ROUTES.newsReview, label: 'خبرهای خودکار', description: 'خبرهای ترجمه‌شدهٔ ابزار خودکار، قبل از انتشار' },
    ],
  },
  {
    id: 'content',
    label: 'محتوای سایت',
    description: 'اخبار، آگهی‌ها و کسب‌وکارها',
    items: [
      { to: ROUTES.news, label: 'اخبار', description: 'نوشتن، ویرایش و حذف خبر' },
      { to: ROUTES.jobs, label: 'آگهی‌های کاری', description: 'همهٔ آگهی‌های استخدام سایت' },
      { to: ROUTES.classifieds, label: 'آگهی‌های متفرقه', description: 'خرید و فروش، اجاره و خدمات' },
      { to: ROUTES.businesses, label: 'کسب‌وکارها', description: 'راهنمای کسب‌وکارهای ایرانی' },
    ],
  },
  {
    id: 'ads',
    label: 'تبلیغات',
    description: 'بنرها، مشتری‌ها و آمار',
    items: [
      { to: ROUTES.ads, label: 'بنرها', description: 'همهٔ تبلیغ‌هایی که در سایت نشان داده می‌شوند' },
      { to: ROUTES.advertisers, label: 'مشتری‌ها و کمپین‌ها', description: 'صاحبان تبلیغ و دورهٔ قراردادشان' },
      { to: ROUTES.reports, label: 'آمار تبلیغات', description: 'چند بار دیده و کلیک شده' },
      { to: ROUTES.placements, label: 'جایگاه‌ها', description: 'جاهایی از سایت که تبلیغ نشان می‌دهند' },
    ],
  },
  {
    id: 'system',
    label: 'تنظیمات پیشرفته',
    description: 'تیم، تاریخچه، ایمیل‌ها و جست‌وجو',
    advanced: true,
    items: [
      { to: ROUTES.team, label: 'تیم و امنیت', description: 'همکاران، نقش‌ها و ورود دومرحله‌ای' },
      { to: ROUTES.audit, label: 'تاریخچهٔ تغییرات', description: 'چه کسی، کی، چه چیزی را عوض کرد' },
      { to: ROUTES.notifications, label: 'ایمیل‌های سیستم', description: 'ایمیل‌های ارسال‌شده و ارسال دوباره' },
      { to: ROUTES.push, label: 'پوش نوتیفیکیشن', description: 'مشترکان موبایل و وب و ارسال اعلان فوری' },
      { to: ROUTES.appConfig, label: 'نسخهٔ اپلیکیشن', description: 'حداقل نسخه، آپدیت اجباری و نگهداری iOS و Android' },
      { to: ROUTES.searchGaps, label: 'جست‌وجوهای بی‌نتیجه', description: 'چیزهایی که کاربران پیدا نکردند' },
      { to: ROUTES.ingestClients, label: 'ابزارهای دریافت خبر', description: 'کلید API ابزارهایی که خبر می‌فرستند' },
    ],
  },
]

// فهرست مسطح برای Topbar و بررسی دسترسی یکپارچه؛ منبع واحد همان NAV_GROUPS است.
export const NAV_ITEMS: NavItem[] = [
  DASHBOARD_NAV_ITEM,
  ...NAV_GROUPS.flatMap((group) => group.items),
]

/** آیا pathname همان مسیر یا زیرمسیر آن است؟ */
export function matchesNavPath(pathname: string, to: string): boolean {
  return pathname === to || (to !== '/' && pathname.startsWith(`${to}/`))
}

/** بخشی که مسیر فعلی در آن است (برای تب‌ها و عنوان بالای صفحه). */
export function findNavGroup(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((group) => group.items.some((item) => matchesNavPath(pathname, item.to)))
}
