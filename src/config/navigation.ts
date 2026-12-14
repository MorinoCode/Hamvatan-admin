import { ROUTES } from '@/config/routes'

export interface NavItem {
  to: string
  label: string
  description: string
}

// دسترسی هر آیتم از `config/access` می‌آید (تابع خالص و تست‌شده)؛ این‌جا فقط داده است.

// آیتم‌های منوی کنار؛ برچسب‌ها متن رابط کاربری‌اند، نه محتوای قابل مدیریت.
export const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.dashboard, label: 'داشبورد', description: 'نمای کلی وضعیت' },
  { to: ROUTES.adRequests, label: 'درخواست‌های آگهی', description: 'بازبینی و تأیید آگهی‌های رسیده از سایت' },
  { to: ROUTES.listings, label: 'آگهی‌های کاربران', description: 'تأیید یا رد آگهی‌های متفرقه و کاری ثبت‌شده در سایت' },
  { to: ROUTES.contentReports, label: 'گزارش‌های تخلف', description: 'رسیدگی به گزارش خبر و آگهی مشکوک' },
  { to: ROUTES.news, label: 'اخبار', description: 'افزودن، ویرایش و حذف خبرهای سایت' },
  { to: ROUTES.jobs, label: 'آگهی‌های کاری', description: 'افزودن، ویرایش و حذف آگهی‌های کاری سایت' },
  { to: ROUTES.classifieds, label: 'آگهی‌های متفرقه', description: 'افزودن، ویرایش و حذف آگهی‌های متفرقه سایت' },
  { to: ROUTES.ads, label: 'تبلیغات', description: 'مدیریت آگهی‌های همه جایگاه‌ها' },
  { to: ROUTES.advertisers, label: 'آگهی‌دهندگان', description: 'مشتریان و کمپین‌ها' },
  { to: ROUTES.businesses, label: 'کسب‌وکارها', description: 'دایرکتوری معرفی و بک‌لینک' },
  { to: ROUTES.placements, label: 'جایگاه‌ها', description: 'محل نمایش در سایت' },
  { to: ROUTES.reports, label: 'گزارش تبلیغات', description: 'نمایش، کلیک و نرخ کلیک کمپین‌ها' },
  { to: ROUTES.searchGaps, label: 'کیفیت جست‌وجو', description: 'عبارت‌های بینتیجه و شکاف محتوا' },
  { to: ROUTES.team, label: 'تیم و امنیت', description: 'نقش‌ها و ورود دومرحله‌ای' },
  { to: ROUTES.audit, label: 'تاریخچه تغییرات', description: 'ردپای کامل تغییرات مدیریتی' },
  { to: ROUTES.notifications, label: 'صندوق اعلان‌ها', description: 'صف ایمیل‌ها، خطای ارسال و ارسال دوباره' },
]
