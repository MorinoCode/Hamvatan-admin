import { useEffect, useState } from 'react'

/** جست‌وجوی جدول را با تأخیر کوتاه به API می‌فرستد تا هر کلید یک درخواست نسازد. */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])

  return debounced
}
