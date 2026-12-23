function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

/** فقط http/https را برمی‌گرداند؛ javascript:/data: و ورودی نامعتبر/کنترلی → null (جلوگیری از XSS در href). */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed || hasControlChars(trimmed)) return null
  try {
    const url = new URL(trimmed)
    return url.protocol === 'http:' || url.protocol === 'https:' ? trimmed : null
  } catch {
    return null
  }
}

/** آدرس امن برای پیش‌نمایش تصویر/رسانه در پنل: مسیر نسبی امن (`/api/...`) یا http/https. */
export function safeMediaSrc(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed || hasControlChars(trimmed)) return null
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.includes('\\')) return null
    return trimmed
  }
  return safeHttpUrl(trimmed)
}
