import './Topbar.css'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { NAV_ITEMS, findNavGroup } from '@/config/navigation'
import { ROUTES } from '@/config/routes'
import { useAuth, useLogout } from '@/hooks/useAuth'
import { useAdminSearch } from '@/hooks/useAdOps'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'

export default function Topbar() {
  const { user } = useAuth()
  const logout = useLogout()
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const search = useAdminSearch(useDebouncedValue(query))
  const results = search.data?.results ?? []

  const current = NAV_ITEMS.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
  )

  return (
    <header className="topbar">
      <div className="topbar__title">
        <span className="topbar__eyebrow">{findNavGroup(location.pathname)?.label ?? 'مدیریت'}</span>
        <strong>{current?.label ?? 'پنل مدیریت'}</strong>
      </div>

      {user?.role === 'admin' && (
        <div className="topbar__search">
          <input
            id="admin-global-search"
            name="customerSearch"
            className="field__control"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            placeholder="جست‌وجوی مشتری: نام، ایمیل، تلفن…"
            aria-label="جست‌وجوی سراسری مشتری"
          />
          {open && query.trim().length >= 2 && (
            <div className="topbar__results">
              {search.isPending && <span className="muted">در حال جست‌وجو…</span>}
              {!search.isPending && results.length === 0 && (
                <span className="muted">نتیجه‌ای پیدا نشد.</span>
              )}
              {results.map((result) => (
                <button
                  key={`${result.kind}-${result.id}`}
                  type="button"
                  className="topbar__result"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    navigate(result.href)
                    setOpen(false)
                    setQuery('')
                  }}
                >
                  <span>{result.label}</span>
                  <span className="muted">{result.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="topbar__user">
        <span className="topbar__user-text">
          <strong>{user?.displayName || 'مدیر'}</strong>
          <span>{user?.email}</span>
        </span>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => navigate(ROUTES.security)}
        >
          امنیت
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {logout.isPending ? 'در حال خروج…' : 'خروج'}
        </button>
      </div>
    </header>
  )
}
