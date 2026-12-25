import { describe, expect, it } from 'vitest'
import { canOpenRoute } from '@/config/access'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'

describe('safeHttpUrl و safeMediaSrc', () => {
  it('فقط http/https و مسیر نسبی امن بدون کاراکتر کنترلی را می‌پذیرد', () => {
    expect(safeHttpUrl('https://a.se/x')).toBe('https://a.se/x')
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpUrl('data:text/html,x')).toBeNull()
    expect(safeHttpUrl('https://a.se/\nx')).toBeNull()
    expect(safeHttpUrl('not a url')).toBeNull()
    expect(safeHttpUrl(null)).toBeNull()

    expect(safeMediaSrc('/api/media/news/a.png')).toBe('/api/media/news/a.png')
    expect(safeMediaSrc('   ')).toBeNull()
    expect(safeMediaSrc('/api/media/\nx.png')).toBeNull()
    expect(safeMediaSrc('//evil.example/x.png')).toBeNull()
    expect(safeMediaSrc('/api\\x.png')).toBeNull()
    expect(safeMediaSrc('javascript:alert(1)')).toBeNull()
  })
})

describe('moderator allowlist (fail-closed)', () => {
  it('مسیر ناشناخته برای ناظر بسته است', () => {
    expect(canOpenRoute('moderator', '/future-page')).toBe(false)
    expect(canOpenRoute('moderator', '/content-reports')).toBe(true)
    expect(canOpenRoute('moderator', '/listings/9')).toBe(true)
  })
})
