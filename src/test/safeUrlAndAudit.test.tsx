import { describe, expect, it } from 'vitest'
import { canOpenRoute } from '@/config/access'
import { safeHttpUrl } from '@/utils/safeUrl'

describe('safeHttpUrl', () => {
  it('فقط http/https را می‌پذیرد', () => {
    expect(safeHttpUrl('https://a.se/x')).toBe('https://a.se/x')
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(safeHttpUrl('data:text/html,x')).toBeNull()
    expect(safeHttpUrl('not a url')).toBeNull()
    expect(safeHttpUrl(null)).toBeNull()
  })
})

describe('moderator allowlist (fail-closed)', () => {
  it('مسیر ناشناخته برای ناظر بسته است', () => {
    expect(canOpenRoute('moderator', '/future-page')).toBe(false)
    expect(canOpenRoute('moderator', '/content-reports')).toBe(true)
    expect(canOpenRoute('moderator', '/listings/9')).toBe(true)
  })
})
