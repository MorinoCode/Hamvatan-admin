// تصمیم‌های دسترسی پنل به‌صورت تابع خالص، تا بدون مرورگر هم قابل آزمون باشند.
// منبع واحد: فهرست مسیرهای فقط‌مدیر و نقش‌های کارکنان. هیچ import‌ای ندارد
// (نه alias، نه JSX) تا با node:test ساده تست شود.

export type PanelRole = 'admin' | 'moderator' | 'finance' | 'member'

/** نقش‌هایی که به پنل راه دارند: admin همه‌کاره، moderator صف بازبینی، finance گزارش. */
export const STAFF_ROLES: PanelRole[] = ['admin', 'moderator', 'finance']

export function isStaffRole(
  role: string | null | undefined,
): role is 'admin' | 'moderator' | 'finance' {
  return role === 'admin' || role === 'moderator' || role === 'finance'
}

/** نقش مالی فقط داشبورد، گزارش و امنیت حساب شخصی را می‌بیند؛ نه صف بازبینی و نه تنظیمات. */
const FINANCE_ROUTES = ['/', '/reports', '/security']

/** ناظر فقط داشبورد، صف‌های بازبینی و امنیت حساب شخصی را می‌بیند. */
const MODERATOR_ROUTES = ['/', '/ad-requests', '/listings', '/content-reports', '/security']

/** مسیرهایی که فقط admin می‌تواند باز کند؛ بقیه پنل برای هر دو نقش کارکنان است. */
export const ADMIN_ONLY_ROUTES = [
  '/ads',
  '/businesses',
  '/news',
  '/jobs',
  '/classifieds',
  '/placements',
  '/team',
  '/audit',
  // گیرنده‌ها ایمیل واقعی کاربران‌اند؛ ناظر/مالی به این صف دسترسی ندارند.
  '/notifications',
  '/push',
  '/app-config',
  '/reports',
  // متن جست‌وجوی کاربران و اولویت‌بندی محتوا؛ نه ناظر و نه مالی.
  '/search-gaps',
  // انتشار خبر و کلید ابزارهای دریافت خودکار، مثل خود بخش اخبار فقط مدیر.
  '/news-review',
  '/ingest-clients',
] as const

function normalizePath(pathname: string): string {
  const path = String(pathname ?? '/').split('?')[0]
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

export function canOpenRoute(role: string | null | undefined, pathname: string): boolean {
  if (!isStaffRole(role)) return false
  if (role === 'admin') return true

  const path = normalizePath(pathname)
  if (role === 'finance') return FINANCE_ROUTES.includes(path)
  // allowlist: مسیر جدید پیش‌فرض بسته است (fail-closed).
  return MODERATOR_ROUTES.some((route) => path === route || (route !== '/' && path.startsWith(`${route}/`)))
}

/** منوی کنار برای هر نقش؛ ورودی تغییر نمی‌کند. */
export function visibleNavItems<T extends { to: string }>(
  items: readonly T[],
  role: string | null | undefined,
): T[] {
  return items.filter((item) => canOpenRoute(role, item.to))
}
