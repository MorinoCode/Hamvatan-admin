import './RequireAdmin.css'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import PageLoader from '@/components/PageLoader/PageLoader'
import { canOpenRoute, isStaffRole } from '@/config/access'
import { ROUTE_PATTERNS } from '@/config/routes'
import { useAuth, useLogout, useTwoFactorRequired } from '@/hooks/useAuth'

interface RequireAdminProps {
  children: ReactNode
  /** مسیر واقعی همین صفحه؛ تصمیم «فقط‌مدیر» از منبع واحد config/access می‌آید. */
  path: string
}

/**
 * گارد مسیرهای پنل:
 * - تا آمدن وضعیت نشست، لودر نشان داده می‌شود.
 * - مهمان به /login می‌رود و بعد از ورود همان صفحه باز می‌شود.
 * - نقش بدون دسترسی، پیام روشن و دکمه خروج می‌بیند (به‌جای خطای API).
 */
export default function RequireAdmin({ children, path }: RequireAdminProps) {
  const { user, isLoading, isError, refetch } = useAuth()
  const twoFactorRequired = useTwoFactorRequired()
  const location = useLocation()
  const logout = useLogout()

  if (isLoading) return <PageLoader label="در حال بررسی دسترسی…" />

  if (isError && !user) {
    return (
      <div className="require-admin__denied">
        <div className="empty-state empty-state--boxed">
          <h2 className="empty-state__title">بررسی وضعیت نشست ناموفق بود</h2>
          <p className="empty-state__description">
            ارتباط با سرور احراز هویت برقرار نشد. برای حفظ امنیت دسترسی، صفحه قفل شد.
          </p>
          <div className="empty-state__action">
            <button type="button" className="btn btn--primary" onClick={() => void refetch?.()}>
              تلاش مجدد
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={ROUTE_PATTERNS.login} replace state={{ from }} />
  }

  if (!isStaffRole(user.role) || !canOpenRoute(user.role, path)) {
    return (
      <div className="require-admin__denied">
        <div className="empty-state empty-state--boxed">
          <h2 className="empty-state__title">این صفحه برای این حساب باز نیست</h2>
          <p className="empty-state__description">
            {isStaffRole(user.role)
              ? 'این بخش فقط برای مدیر کامل (admin) است. نقش «ناظر» به صف بازبینی درخواست‌ها و «مالی» به داشبورد و گزارش تبلیغات دسترسی دارد.'
              : 'برای ورود به پنل، حسابی با نقش admin، moderator یا finance لازم است. با حساب دیگری وارد شوید.'}
          </p>
          <div className="empty-state__action">
            <button type="button" className="btn btn--primary" onClick={() => logout.mutate()}>
              خروج و ورود با حساب دیگر
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (
    twoFactorRequired === true &&
    (user.role === 'admin' || user.role === 'moderator') &&
    user.twoFactorEnabled === false &&
    path !== ROUTE_PATTERNS.security &&
    location.pathname !== ROUTE_PATTERNS.security
  ) {
    return <Navigate to={ROUTE_PATTERNS.security} replace />
  }

  return children
}
