import './Sidebar.css'
import { NavLink } from 'react-router-dom'
import { visibleNavItems } from '@/config/access'
import { env } from '@/config/env'
import { NAV_ITEMS } from '@/config/navigation'
import { ROUTES } from '@/config/routes'
import { useAuth } from '@/hooks/useAuth'

export default function Sidebar() {
  const { user } = useAuth()
  // moderator فقط مسیرهای صف/داشبورد را می‌بیند؛ مسیرهای فقط‌مدیر در App هم گارد دارند.
  const items = visibleNavItems(NAV_ITEMS, user?.role)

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
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === ROUTES.dashboard}
            className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`}
          >
            <span className="sidebar__link-label">{item.label}</span>
            <span className="sidebar__link-description">{item.description}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__foot">
        <a className="sidebar__site-link" href={env.siteUrl} target="_blank" rel="noreferrer">
          مشاهده سایت ↗
        </a>
        <p className="sidebar__note">تغییرات تبلیغات مستقیماً از دیتابیس سایت خوانده می‌شود.</p>
      </div>
    </aside>
  )
}
