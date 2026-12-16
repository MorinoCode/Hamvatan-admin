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

// منوی کنار فقط «بخش»ها را نشان می‌دهد (حداکثر ۵ ردیف)؛ صفحه‌های هر بخش
// به‌صورت تب بالای محتوا می‌آیند (SectionTabs). هر بخش به اولین صفحهٔ مجاز می‌رود.
export default function Sidebar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  // همان کوئری داشبورد (کش مشترک)؛ عدد کنار هر بخش = کارهای منتظر رسیدگی.
  const attention = useDashboard().data?.attention

  const showDashboard = canOpenRoute(user?.role, DASHBOARD_NAV_ITEM.to)
  const sections = NAV_GROUPS.map((group) => ({
    ...group,
    items: visibleNavItems(group.items, user?.role),
  })).filter((group) => group.items.length > 0)
  const mainSections = sections.filter((group) => !group.advanced)
  const advancedSections = sections.filter((group) => group.advanced)

  function renderSection(group: (typeof sections)[number]) {
    const isActive = group.items.some((item) => matchesNavPath(pathname, item.to))
    const pending = group.items.reduce((sum, item) => sum + attentionCountFor(attention, item.to), 0)
    return (
      <NavLink
        key={group.id}
        to={group.items[0].to}
        className={`sidebar__link${isActive ? ' is-active' : ''}${group.advanced ? ' sidebar__link--muted' : ''}`}
        aria-current={isActive ? 'page' : undefined}
      >
        <span className="sidebar__link-row">
          <span className="sidebar__link-label">{group.label}</span>
          <PendingBadge count={pending} />
        </span>
        <span className="sidebar__link-description">{group.description}</span>
      </NavLink>
    )
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo" aria-hidden="true">
          T
        </span>
        <div className="sidebar__brand-text">
          <strong>{env.appName}</strong>
          <span>پنل مدیریت</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="منوی مدیریت">
        {showDashboard && (
          <NavLink
            to={DASHBOARD_NAV_ITEM.to}
            end
            className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
          >
            <span className="sidebar__link-label">{DASHBOARD_NAV_ITEM.label}</span>
            <span className="sidebar__link-description">{DASHBOARD_NAV_ITEM.description}</span>
          </NavLink>
        )}

        {mainSections.map(renderSection)}

        {advancedSections.length > 0 && (
          <>
            <span className="sidebar__divider" role="separator" />
            {advancedSections.map(renderSection)}
          </>
        )}
      </nav>

      <div className="sidebar__foot">
        <a className="sidebar__site-link" href={env.siteUrl} target="_blank" rel="noreferrer">
          مشاهده سایت ↗
        </a>
      </div>
    </aside>
  )
}
