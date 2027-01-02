import './Modal.css'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /** عرض بیشتر برای فرم‌های بزرگ مثل ویرایش آگهی */
  size?: 'md' | 'lg'
}

// ترتیب طبیعی Tab در مرورگر: فقط عناصر قابل فوکوس و فعال.
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * دیالوگ مشترک پنل: بسته‌شدن با Escape و کلیک روی پس‌زمینه، قفل اسکرول صفحه،
 * مهار Tab داخل دیالوگ (پشت صفحه inert می‌شود) و بازگرداندن فوکوس به عنصری که
 * دیالوگ را باز کرده بود.
 */
export default function Modal({ open, title, description, onClose, children, footer, size = 'md' }: ModalProps) {
  const openerRef = useRef<HTMLElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  // onClose معمولاً تابع inline است؛ با نگه‌داشتنش در ref، افکت فقط با باز/بسته
  // شدن اجرا می‌شود و هر رندر فوکوس را به ابتدای دیالوگ پرت نمی‌کند.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return

    // فوکوس پیش از باز شدن مال دکمه‌ای است که دیالوگ را باز کرده؛ بستن دیالوگ
    // باید کاربر کیبورد/screen reader را همان‌جا برگرداند، نه ابتدای صفحه.
    if (document.activeElement instanceof HTMLElement) openerRef.current = document.activeElement

    // پورتال هم‌زمان رندر می‌شود؛ وقتی open است ref پیش از اجرای افکت پر شده.
    const dialog = dialogRef.current!
    const focusables = () => [
      ...dialog.querySelectorAll<HTMLElement>(FOCUSABLE),
    ]

    // اولین کنترل دیالوگ فوکوس می‌گیرد تا Tab از پشت صفحه شروع نشود.
    // دکمهٔ «بستن» هدر همیشه هست، پس اولین کنترل وجود دارد.
    focusables()[0].focus()

    // پشت دیالوگ inert می‌شود تا کلیک/فوکوس ماوس و screen reader به آن نرسد.
    const root = document.getElementById('root')
    const rootWasInert = root?.inert ?? false
    if (root) root.inert = true

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = focusables()
      if (!items.length) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const firstItem = items[0]
      const lastItem = items[items.length - 1]
      const active = document.activeElement
      if (!dialog.contains(active)) {
        event.preventDefault()
        firstItem.focus()
        return
      }
      if (event.shiftKey && active === firstItem) {
        event.preventDefault()
        lastItem.focus()
      } else if (!event.shiftKey && active === lastItem) {
        event.preventDefault()
        firstItem.focus()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      if (root) root.inert = rootWasInert
      const opener = openerRef.current
      openerRef.current = null
      if (opener?.isConnected) opener.focus()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className={`modal modal--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabIndex={-1}
      >
        <header className="modal__head">
          <div>
            <h2 className="modal__title" id="modal-title">
              {title}
            </h2>
            {description && <p className="modal__description">{description}</p>}
          </div>
          <button type="button" className="btn btn--ghost btn--sm modal__close" onClick={onClose} aria-label="بستن">
            بستن
          </button>
        </header>

        <div className="modal__body">{children}</div>

        {footer && <footer className="modal__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
