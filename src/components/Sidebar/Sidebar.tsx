import './Sidebar.css'
import { NavLink, useLocation } from 'react-router-dom'
import { canOpenRoute, visibleNavItems } from '@/config/access'
import { attentionCountFor } from '@/config/attention'
import { env } from '@/config/env'
import { DASHBOARD_NAV_ITEM, NAV_GROUPS, matchesNavPath } from '@/config/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useDashboard } from '@/hooks/useDashboard'

function PendingBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="sidebar__badge" aria-label={`${count} مورد منتظر رسیدگی`}>
      {count.toLocaleString('fa-IR')}
    </span>
  )
}

/**
 * منوی کنار ساده و دسته‌بندی‌شده بدون آیکون و متن اضافی:
 * مسیرهای مرتبط در دسته‌های مفهومی مستقیم در دسترس‌اند.
 */
export default function Sidebar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const attention = useDashboard().data?.attention

  const showDashboard = canOpenRoute(user?.role, DASHBOARD_NAV_ITEM.to)
  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: visibleNavItems(group.items, user?.role),
  })).filter((group) => group.items.length > 0)

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <strong>{env.appName}</strong>
        <span>پنل مدیریت</span>
      </div>

      <nav className="sidebar__nav" aria-label="منوی مدیریت">
        {showDashboard && (
          <NavLink
            to={DASHBOARD_NAV_ITEM.to}
            end
            className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
          >
            <span className="sidebar__link-label">{DASHBOARD_NAV_ITEM.label}</span>
          </NavLink>
        )}

        {groups.map((group) => (
          <div key={group.id} className="sidebar__group">
            <div className="sidebar__group-label">{group.label}</div>
            <div className="sidebar__group-items">
              {group.items.map((item) => {
                const isActive = matchesNavPath(pathname, item.to)
                const pending = attentionCountFor(attention, item.to)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`sidebar__link${isActive ? ' is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="sidebar__link-label">{item.label}</span>
                    <PendingBadge count={pending} />
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebar__foot">
        <a className="sidebar__site-link" href={env.siteUrl} target="_blank" rel="noreferrer">
          مشاهده سایت
        </a>
      </div>
    </aside>
  )
}
