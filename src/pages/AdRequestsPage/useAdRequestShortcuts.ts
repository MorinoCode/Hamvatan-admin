import { useEffect } from 'react'

const ACTIONS: Record<string, string> = {
  a: 'تأیید',
  e: 'ویرایش',
  i: 'اطلاعات',
  r: 'رد',
  m: 'واگذاری',
}

/**
 * میان‌برهای بازبینی: j/k بین ردیف‌ها، a/e/i/r/m روی ردیف فوکوس‌شده. داخل
 * فیلدهای فرم و وقتی دیالوگی باز است (disabled) غیرفعال می‌مانند تا تایپ را نخورند.
 */
export function useAdRequestShortcuts(disabled: boolean) {
  useEffect(() => {
    if (disabled) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return
      if (event.key !== 'j' && event.key !== 'k' && !(event.key in ACTIONS)) return

      const rows = [...document.querySelectorAll<HTMLElement>('.ad-requests-table tbody tr')]
      if (!rows.length) return
      const activeRow = target?.closest('tr') ?? rows[0]
      const index = rows.indexOf(activeRow)

      if (event.key === 'j' || event.key === 'k') {
        const step = event.key === 'j' ? 1 : -1
        const next = rows[Math.min(Math.max(index + step, 0), rows.length - 1)]
        next.querySelector<HTMLButtonElement>('.table__actions .btn')?.focus()
        event.preventDefault()
        return
      }

      const label = ACTIONS[event.key]
      const button = [...activeRow.querySelectorAll<HTMLButtonElement>('.table__actions .btn')].find(
        (item) => item.textContent?.trim() === label,
      )
      if (button && !button.disabled) {
        button.click()
        event.preventDefault()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [disabled])
}
