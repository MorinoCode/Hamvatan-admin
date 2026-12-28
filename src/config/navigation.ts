import { ROUTES } from '@/config/routes'

export interface NavItem {
  to: string
  label: string
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

// دسترسی هر آیتم از `config/access` می‌آید؛ این‌جا فقط ساختار و دسته‌بندی منوی پنل است.

export const DASHBOARD_NAV_ITEM: NavItem = {
  to: ROUTES.dashboard,
  label: 'داشبورد',
}

// همهٔ مسیرهای مرتبط در ۵ دستهٔ مفهومی و ساده زیر هم در منوی کنار نمایش داده می‌شوند.
export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'review',
    label: 'صف‌های بررسی',
    items: [
      { to: ROUTES.listings, label: 'آگهی‌های کاربران' },
      { to: ROUTES.adRequests, label: 'درخواست‌های تبلیغ' },
      { to: ROUTES.newsReview, label: 'خبرهای خودکار' },
      { to: ROUTES.contentReports, label: 'گزارش‌های تخلف' },
    ],
  },
  {
    id: 'content',
    label: 'محتوا',
    items: [
      { to: ROUTES.news, label: 'اخبار' },
      { to: ROUTES.jobs, label: 'آگهی‌های کاری' },
      { to: ROUTES.classifieds, label: 'آگهی‌های متفرقه' },
      { to: ROUTES.businesses, label: 'کسب‌وکارها' },
    ],
  },
  {
    id: 'ads',
    label: 'تبلیغات',
    items: [
      { to: ROUTES.ads, label: 'بنرها' },
      { to: ROUTES.reports, label: 'آمار تبلیغات' },
    ],
  },
  {
    id: 'comms',
    label: 'اطلاع‌رسانی و اپ',
    items: [
      { to: ROUTES.push, label: 'پوش نوتیفیکیشن' },
      { to: ROUTES.notifications, label: 'ایمیل‌های سیستم' },
      { to: ROUTES.appConfig, label: 'نسخهٔ اپلیکیشن' },
      { to: ROUTES.searchGaps, label: 'جست‌وجوهای بی‌نتیجه' },
    ],
  },
  {
    id: 'system',
    label: 'سیستم',
    items: [
      { to: ROUTES.team, label: 'تیم و امنیت' },
      { to: ROUTES.ingestClients, label: 'ابزارهای دریافت خبر' },
      { to: ROUTES.audit, label: 'تاریخچهٔ تغییرات' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = [
  DASHBOARD_NAV_ITEM,
  ...NAV_GROUPS.flatMap((group) => group.items),
]

/** آیا pathname همان مسیر یا زیرمسیر آن است؟ */
export function matchesNavPath(pathname: string, to: string): boolean {
  return pathname === to || (to !== '/' && pathname.startsWith(`${to}/`))
}

/** بخشی که مسیر فعلی در آن است (برای عنوان بالای صفحه). */
export function findNavGroup(pathname: string): NavGroup | undefined {
  return NAV_GROUPS.find((group) => group.items.some((item) => matchesNavPath(pathname, item.to)))
}
