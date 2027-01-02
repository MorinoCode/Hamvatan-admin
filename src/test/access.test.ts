import { describe, expect, it } from 'vitest'
import {
  ADMIN_ONLY_ROUTES,
  STAFF_ROLES,
  canOpenRoute,
  isStaffRole,
  visibleNavItems,
} from '@/config/access'

describe('isStaffRole', () => {
  it('نقش‌های کارکنان را می‌پذیرد', () => {
    for (const role of STAFF_ROLES) expect(isStaffRole(role)).toBe(true)
  })

  it('نقش کاربر عادی و مقادیر خالی را رد می‌کند', () => {
    expect(isStaffRole('member')).toBe(false)
    expect(isStaffRole('')).toBe(false)
    expect(isStaffRole(null)).toBe(false)
    expect(isStaffRole(undefined)).toBe(false)
    expect(isStaffRole('Admin')).toBe(false)
  })
})

describe('canOpenRoute', () => {
  it('برای غیرکارکنان همه مسیرها بسته است', () => {
    expect(canOpenRoute(null, '/')).toBe(false)
    expect(canOpenRoute('member', '/')).toBe(false)
    expect(canOpenRoute(undefined, '/reports')).toBe(false)
  })

  it('مدیر به همه مسیرها دسترسی دارد', () => {
    expect(canOpenRoute('admin', '/')).toBe(true)
    expect(canOpenRoute('admin', '/news')).toBe(true)
    expect(canOpenRoute('admin', '/each-unknown/route')).toBe(true)
  })

  it('نقش مالی فقط داشبورد، گزارش و امنیت حساب را می‌بیند', () => {
    expect(canOpenRoute('finance', '/')).toBe(true)
    expect(canOpenRoute('finance', '/reports')).toBe(true)
    expect(canOpenRoute('finance', '/security')).toBe(true)
    expect(canOpenRoute('finance', '/reports/2026')).toBe(false)
    expect(canOpenRoute('finance', '/news')).toBe(false)
    expect(canOpenRoute('finance', '/team')).toBe(false)
  })

  it('ناظر مسیرهای فقط‌مدیر را نمی‌بیند و صف بازبینی و امنیت حساب را می‌بیند', () => {
    for (const route of ADMIN_ONLY_ROUTES) expect(canOpenRoute('moderator', route)).toBe(false)
    expect(canOpenRoute('moderator', '/ad-requests')).toBe(true)
    expect(canOpenRoute('moderator', '/listings')).toBe(true)
    expect(canOpenRoute('moderator', '/content-reports')).toBe(true)
    expect(canOpenRoute('moderator', '/security')).toBe(true)
    expect(canOpenRoute('moderator', '/')).toBe(true)
  })

  it('اسلش انتهایی و query را نادیده می‌گیرد', () => {
    expect(canOpenRoute('moderator', '/news/')).toBe(false)
    expect(canOpenRoute('moderator', '/news?page=2')).toBe(false)
    expect(canOpenRoute('finance', '/reports/?range=7')).toBe(true)
    expect(canOpenRoute('moderator', '/ad-requests/42?tab=info')).toBe(true)
  })

  it('مسیر خالی را مسیر ریشه حساب نمی‌کند', () => {
    // router همیشه pathname می‌دهد؛ رشتهٔ خالی مسیر شناخته‌شده‌ای نیست.
    expect(canOpenRoute('finance', '')).toBe(false)
    expect(canOpenRoute('finance', '/')).toBe(true)
  })
})

describe('visibleNavItems', () => {
  const items = [
    { to: '/', label: 'داشبورد' },
    { to: '/news', label: 'اخبار' },
    { to: '/ad-requests', label: 'درخواست‌ها' },
    { to: '/reports', label: 'گزارش' },
  ]

  it('برای مدیر همه آیتم‌ها می‌مانند', () => {
    expect(visibleNavItems(items, 'admin')).toEqual(items)
  })

  it('برای مالی فقط داشبورد و گزارش می‌ماند', () => {
    expect(visibleNavItems(items, 'finance')).toEqual([items[0], items[3]])
  })

  it('برای ناظر آیتم‌های فقط‌مدیر حذف می‌شوند', () => {
    expect(visibleNavItems(items, 'moderator')).toEqual([items[0], items[2]])
  })

  it('آرایهٔ ورودی را تغییر نمی‌دهد', () => {
    const copy = [...items]
    visibleNavItems(items, 'finance')
    expect(items).toEqual(copy)
  })
})
