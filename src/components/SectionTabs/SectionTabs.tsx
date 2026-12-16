import './SectionTabs.css'
import { NavLink, useLocation } from 'react-router-dom'
import { visibleNavItems } from '@/config/access'
import { attentionCountFor } from '@/config/attention'
import { findNavGroup } from '@/config/navigation'
import { useAuth } from '@/hooks/useAuth'
import { useDashboard } from '@/hooks/useDashboard'

// تب‌های بخش فعلی بالای صفحه: صفحه‌های مرتبط (مثلاً همهٔ صفحه‌های تبلیغات)
// زیر یک بخش منو جمع می‌شوند و این‌جا با یک کلیک بینشان جابه‌جا می‌شوید.
export default function SectionTabs() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const attention = useDashboard().data?.attention

  const group = findNavGroup(pathname)
  const items = group ? visibleNavItems(group.items, user?.role) : []
  if (!group || items.length < 2) return null

  return (
    <nav className="section-tabs" aria-label={`صفحه‌های بخش ${group.label}`}>
      {items.map((item) => {
        const pending = attentionCountFor(attention, item.to)
        return (
          <NavLink
            key={item.to}
            to={item.to}
            title={item.description}
            className={({ isActive }) => `section-tabs__tab${isActive ? ' is-active' : ''}`}
          >
            {item.label}
            {pending > 0 && (
              <span className="section-tabs__badge" aria-label={`${pending} مورد منتظر رسیدگی`}>
                {pending.toLocaleString('fa-IR')}
              </span>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
