import type { BadgeTone } from '@/constants/ads'
import type { OutboxStatus } from '@/types'

// برچسب‌های صندوق اعلان‌ها. فهرست قالب‌ها آینهٔ `backend/src/lib/outbox.js`
// (`renderNotification`/`SENSITIVE_TEMPLATES`) است؛ قالب ناشناخته با همان
// شناسه خام نشان داده می‌شود تا ردیف تازه هرگز پنهان نشود.

export const OUTBOX_STATUSES: OutboxStatus[] = ['queued', 'sent', 'skipped', 'failed']

export const OUTBOX_STATUS_LABELS: Record<OutboxStatus, string> = {
  queued: 'در صف',
  sent: 'ارسال‌شده',
  skipped: 'ردشده',
  failed: 'ناموفق',
}

export const OUTBOX_STATUS_TONES: Record<OutboxStatus, BadgeTone> = {
  queued: 'info',
  sent: 'success',
  skipped: 'warning',
  failed: 'danger',
}

export const OUTBOX_TEMPLATE_LABELS: Record<string, string> = {
  request_approved: 'تأیید درخواست تبلیغ',
  request_rejected: 'رد درخواست تبلیغ',
  request_needs_info: 'نیاز درخواست تبلیغ به اطلاعات',
  listing_approved: 'تأیید آگهی کاربر',
  listing_rejected: 'رد آگهی کاربر',
  password_reset: 'بازیابی رمز عبور',
  email_verification: 'تأیید ایمیل حساب',
  saved_alert_welcome: 'فعال‌شدن هشدار جست‌وجو',
  saved_alert: 'آگهی‌های تازهٔ هشدار جست‌وجو',
  ad_request_overdue: 'یادآوری داخلی درخواست معوق',
}

export const OUTBOX_TEMPLATE_OPTIONS = Object.entries(OUTBOX_TEMPLATE_LABELS).map(
  ([value, label]) => ({ value, label }),
)

export function outboxTemplateLabel(template: string): string {
  return OUTBOX_TEMPLATE_LABELS[template] ?? template
}
