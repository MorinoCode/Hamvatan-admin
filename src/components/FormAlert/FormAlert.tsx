import './FormAlert.css'
import type { ReactNode } from 'react'

type AlertTone = 'error' | 'success' | 'info'

interface FormAlertProps {
  tone?: AlertTone
  children?: ReactNode
  /**
   * خطاهای فیلدی پاسخ API (`fields`). پیام کلی («اطلاعات ارسالی معتبر نیست»)
   * نمی‌گوید کدام فیلد مشکل دارد؛ اینجا هر فیلد با برچسب فارسی‌اش می‌آید.
   */
  fields?: Record<string, string>
  /** نگاشت کلید فیلد به برچسب فارسی؛ کلید ناشناخته خودش نمایش داده می‌شود. */
  fieldLabels?: Record<string, string>
  /**
   * فیلدهایی که پیامشان کنار خود ورودی نمایش داده شده است؛ در خلاصه تکرار
   * نمی‌شوند. فیلدهای بدون ورودی (مثل version یا فیلدهای رابطه‌ای) می‌مانند تا
   * خطای سرور هیچ‌وقت کامل پنهان نشود.
   */
  shown?: readonly string[]
}

export default function FormAlert({ tone = 'error', children, fields, fieldLabels, shown }: FormAlertProps) {
  const entries = fields
    ? Object.entries(fields).filter(
        ([field, message]) => Boolean(message) && !shown?.includes(field),
      )
    : []
  if (!children && entries.length === 0) return null

  return (
    <div
      className={`form-alert form-alert--${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
    >
      {children}
      {entries.length > 0 && (
        <ul className="form-alert__fields">
          {entries.map(([field, message]) => (
            <li key={field}>
              <strong className="form-alert__field">{fieldLabels?.[field] ?? field}:</strong> {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
