import './AdvancedSection.css'
import { useState, type ReactNode } from 'react'

interface AdvancedSectionProps {
  /** برچسب سرتیتر؛ پیش‌فرض «تنظیمات بیشتر (اختیاری)» */
  summary?: string
  /** باز بودن اولیه؛ والد آن را از خطای اعتبارسنجی یا مقدار موجود فیلدها می‌سازد */
  defaultOpen?: boolean
  children: ReactNode
}

/**
 * بخش جمع‌شونده برای فیلدهای اختیاری/پیشرفتهٔ فرم‌های بلند (با <details> بومی).
 * اگر defaultOpen بعد از رندر اول true شود (مثلاً خطای اعتبارسنجی)، بخش
 * خودکار باز می‌شود؛ بستن دستی کاربر هیچ‌وقت توسط خود کامپوننت بازگردانده نمی‌شود.
 */
export default function AdvancedSection({
  summary = 'تنظیمات بیشتر (اختیاری)',
  defaultOpen = false,
  children,
}: AdvancedSectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  const [previousDefault, setPreviousDefault] = useState(defaultOpen)

  // فقط گذار false→true بخش را باز می‌کند.
  if (defaultOpen !== previousDefault) {
    setPreviousDefault(defaultOpen)
    if (defaultOpen) setOpen(true)
  }

  return (
    <details
      className="advanced-section"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="advanced-section__summary">{summary}</summary>
      <div className="advanced-section__body form-grid">{children}</div>
    </details>
  )
}
