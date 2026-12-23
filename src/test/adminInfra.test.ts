import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  toDateTimeInputValue,
  fromDateTimeInputValue,
  todayDateTimeInputValue,
  daysFromNowDateTimeInputValue,
} from '@/utils/format'
import { slugifyBusinessName } from '@/utils/slug'
import {
  AD_IMAGE_ACCEPT,
  AD_IMAGE_MAX_BYTES,
  AdImageError,
  inspectAdImage,
} from '@/lib/creativeImage'
import { LOGO_ACCEPT, LogoImageError, inspectLogoImage } from '@/lib/businessLogo'
import { queryClient } from '@/lib/queryClient'
import { NAV_ITEMS } from '@/config/navigation'
import { ROUTES, ROUTE_PATTERNS } from '@/config/routes'
import {
  OUTBOX_STATUSES,
  OUTBOX_STATUS_LABELS,
  OUTBOX_STATUS_TONES,
  OUTBOX_TEMPLATE_LABELS,
  OUTBOX_TEMPLATE_OPTIONS,
  outboxTemplateLabel,
} from '@/constants/notifications'
import {
  SEARCH_GAP_DAYS,
  SEARCH_SCOPE_LABELS,
  SEARCH_SCOPE_OPTIONS,
  searchScopeLabel,
} from '@/constants/searchScopes'

describe('utils/format', () => {
  it('formatDate خالی، نامعتبر و معتبر را پوشش می‌دهد', () => {
    expect(formatDate()).toBe('—')
    expect(formatDate(null)).toBe('—')
    expect(formatDate('')).toBe('—')
    expect(formatDate('not-a-date')).toBe('not-a-date')
    expect(formatDate('2026-01-02T00:00:00.000Z')).toMatch(/[۰-۹]/)
    expect(formatDate(new Date('2026-01-02T00:00:00.000Z'))).toMatch(/[۰-۹]/)
    expect(formatDate(0)).toBe('—')
  })

  it('formatDateTime همهٔ حالت‌ها را پوشش می‌دهد', () => {
    expect(formatDateTime()).toBe('—')
    expect(formatDateTime(null)).toBe('—')
    expect(formatDateTime('bad')).toBe('bad')
    expect(formatDateTime('2026-01-02T10:30:00.000Z')).toMatch(/[۰-۹]/)
    expect(formatDateTime(new Date('2026-01-02T10:30:00.000Z'))).toMatch(/[۰-۹]/)
  })

  it('formatNumber مقدار نامعتبر و عدد را پوشش می‌دهد', () => {
    expect(formatNumber(null)).toBe('—')
    expect(formatNumber(undefined)).toBe('—')
    expect(formatNumber(Number.NaN)).toBe('—')
    expect(formatNumber(Infinity)).toBe('—')
    expect(formatNumber(1234)).toMatch(/[۰-۹]/)
    expect(formatNumber(0)).toMatch(/[۰-۹]/)
  })

  it('formatPercent رقم اعشار و حالت نامعتبر را پوشش می‌دهد', () => {
    expect(formatPercent(null)).toBe('—')
    expect(formatPercent(undefined)).toBe('—')
    expect(formatPercent(Number.NaN)).toBe('—')
    expect(formatPercent(0.1234)).toContain('٪')
    expect(formatPercent(0.5, 0)).toContain('٪')
  })

  it('toDateTimeInputValue حالت خالی، نامعتبر و معتبر را می‌دهد', () => {
    expect(toDateTimeInputValue()).toBe('')
    expect(toDateTimeInputValue(null)).toBe('')
    expect(toDateTimeInputValue('bad')).toBe('')
    expect(toDateTimeInputValue('2026-03-04T05:06:07.000Z')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('fromDateTimeInputValue معتبر و نامعتبر را پوشش می‌دهد', () => {
    expect(fromDateTimeInputValue('bad')).toBe('')
    expect(fromDateTimeInputValue('2026-03-04T05:06')).toMatch(/Z$/)
  })

  it('مقادیر نسبی امروز/آینده را می‌سازد', () => {
    expect(todayDateTimeInputValue()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    expect(daysFromNowDateTimeInputValue(2)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
})

describe('utils/slug', () => {
  it('نام لاتین را به slug تبدیل می‌کند', () => {
    expect(slugifyBusinessName('  Café & Bär  ')).toBe('cafe-bar')
    expect(slugifyBusinessName('---')).toBe('')
    expect(slugifyBusinessName('نام فارسی')).toBe('')
    expect(slugifyBusinessName('a'.repeat(120))).toHaveLength(100)
  })
})

describe('lib/creativeImage', () => {
  const originalImage = globalThis.Image
  const createObjectURL = vi.fn(() => 'blob:test')
  const revokeObjectURL = vi.fn()
  let behavior: 'load' | 'error' | 'zero' = 'load'
  let width = 800
  let height = 600

  class FakeImage {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    naturalWidth = 0
    naturalHeight = 0
    set src(_value: string) {
      queueMicrotask(() => {
        if (behavior === 'error') {
          this.onerror?.()
          return
        }
        this.naturalWidth = behavior === 'zero' ? 0 : width
        this.naturalHeight = behavior === 'zero' ? 0 : height
        this.onload?.()
      })
    }
  }

  beforeEach(() => {
    behavior = 'load'
    width = 800
    height = 600
    createObjectURL.mockClear()
    revokeObjectURL.mockClear()
    vi.stubGlobal('Image', FakeImage)
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
  })

  afterEach(() => {
    vi.stubGlobal('Image', originalImage)
    vi.unstubAllGlobals()
  })

  const PNG_HEADER = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])
  const file = (overrides: Partial<{ type: string; bytes: BlobPart }> = {}) =>
    new File([overrides.bytes ?? PNG_HEADER], 'a.png', { type: overrides.type ?? 'image/png' })

  it('نوع غیرمجاز را رد می‌کند', async () => {
    await expect(inspectAdImage(file({ type: 'image/gif' }))).rejects.toThrow(AdImageError)
  })

  it('فایل با پسوند یا MIME جعلی را با امضای بایت رد می‌کند', async () => {
    await expect(inspectAdImage(file({ bytes: 'not-a-png' }))).rejects.toThrow('هم‌خوانی ندارد')
  })

  it('فایل خالی را رد می‌کند', async () => {
    const empty = file()
    Object.defineProperty(empty, 'size', { value: 0 })
    await expect(inspectAdImage(empty)).rejects.toThrow('فایل انتخابی خالی است')
  })

  it('فایل بزرگ را رد می‌کند', async () => {
    const big = file()
    Object.defineProperty(big, 'size', { value: AD_IMAGE_MAX_BYTES + 1 })
    await expect(inspectAdImage(big)).rejects.toThrow('حجم تصویر')
  })

  it('ابعاد بزرگ‌تر از سقف را رد می‌کند', async () => {
    width = 5000
    await expect(inspectAdImage(file())).rejects.toThrow('ابعاد تصویر')
  })

  it('تصویر معتبر ابعاد را برمی‌گرداند', async () => {
    await expect(inspectAdImage(file())).resolves.toEqual({ width: 800, height: 600 })
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test')
  })

  it('تصویر بدون ابعاد را رد می‌کند', async () => {
    behavior = 'zero'
    await expect(inspectAdImage(file())).rejects.toThrow('ابعاد تصویر خوانده نشد')
  })

  it('خطای بارگذاری تصویر را منتقل می‌کند', async () => {
    behavior = 'error'
    await expect(inspectAdImage(file())).rejects.toThrow('فایل تصویر خوانده نشد')
  })

  it('پوشش لوگو همان تابع و نوع مجاز است', () => {
    expect(LOGO_ACCEPT).toBe(AD_IMAGE_ACCEPT)
    expect(LogoImageError).toBe(AdImageError)
    expect(inspectLogoImage).toBe(inspectAdImage)
  })
})

describe('config', () => {
  it('تنظیمات پیش‌فرض queryClient مطابق سیاست پنل است', () => {
    const queries = queryClient.getDefaultOptions().queries!
    expect(queries.staleTime).toBe(15000)
    expect(queries.gcTime).toBe(300000)
    expect(queries.retry).toBe(1)
    expect(queries.refetchOnWindowFocus).toBe(true)
    expect(queryClient.getDefaultOptions().mutations!.retry).toBe(0)
  })

  it('همهٔ آیتم‌های منو مسیر و متن دارند', () => {
    expect(new Set(NAV_ITEMS.map((item) => item.to)).size).toBe(NAV_ITEMS.length)
    for (const item of NAV_ITEMS) {
      expect(item.label).toBeTruthy()
      expect(item.description).toBeTruthy()
    }
  })

  it('ROUTES همان الگوهاست', () => {
    expect(ROUTES).toEqual(ROUTE_PATTERNS)
    expect(ROUTES.login).toBe('/login')
  })
})

describe('constants', () => {
  it('وضعیت‌ها و قالب‌های صندوق اعلان کامل‌اند', () => {
    expect(OUTBOX_STATUSES).toEqual(['queued', 'sent', 'skipped', 'failed'])
    for (const status of OUTBOX_STATUSES) {
      expect(OUTBOX_STATUS_LABELS[status]).toBeTruthy()
      expect(OUTBOX_STATUS_TONES[status]).toBeTruthy()
    }
    expect(OUTBOX_TEMPLATE_OPTIONS).toHaveLength(Object.keys(OUTBOX_TEMPLATE_LABELS).length)
    expect(outboxTemplateLabel('request_approved')).toBe(OUTBOX_TEMPLATE_LABELS.request_approved)
    expect(outboxTemplateLabel('unknown_template')).toBe('unknown_template')
  })

  it('دامنه‌های جست‌وجو برچسب و گزینه دارند', () => {
    expect(SEARCH_SCOPE_OPTIONS).toHaveLength(4)
    for (const option of SEARCH_SCOPE_OPTIONS) {
      expect(option.label).toBe(SEARCH_SCOPE_LABELS[option.value as keyof typeof SEARCH_SCOPE_LABELS])
    }
    expect(SEARCH_GAP_DAYS).toEqual([7, 30, 90])
    expect(searchScopeLabel(null)).toBe('همه')
    expect(searchScopeLabel(undefined)).toBe('همه')
    expect(searchScopeLabel('news')).toBe('اخبار')
    expect(searchScopeLabel('unknown' as never)).toBe('unknown')
  })
})

describe('config/env', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('مقادیر env را می‌خواند', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example')
    vi.stubEnv('VITE_SITE_URL', 'https://site.example')
    vi.resetModules()
    const { env } = await import('@/config/env')
    expect(env.apiBaseUrl).toBe('https://api.example')
    expect(env.siteUrl).toBe('https://site.example')
    expect(env.appName).toBe('Hamvatan.se')
  })

  it('بدون مقدار از پیش‌فرض استفاده می‌کند', async () => {
    vi.stubEnv('VITE_API_BASE_URL', undefined)
    vi.stubEnv('VITE_SITE_URL', undefined)
    vi.resetModules()
    const { env } = await import('@/config/env')
    expect(env.apiBaseUrl).toBe('/api')
    expect(env.siteUrl).toBe('http://localhost:5180')
  })
})
