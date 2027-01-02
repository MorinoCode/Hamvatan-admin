import type { BadgeTone } from '@/constants/ads'
import type {
  ContentReportReason,
  ContentReportStatus,
  ContentReportTargetType,
} from '@/types'
import { formatNumber } from '@/utils/format'

export const TARGET_LABELS: Record<ContentReportTargetType, string> = {
  classified: 'آگهی متفرقه',
  job: 'آگهی کاری',
  news: 'خبر',
  business: 'کسب‌وکار',
}

export const REASON_LABELS: Record<ContentReportReason, string> = {
  scam: 'کلاهبرداری',
  spam: 'تبلیغات مزاحم',
  copyright: 'نقض حق نشر',
  inappropriate: 'محتوای نامناسب',
  other: 'سایر',
}

export const STATUS_LABELS: Record<ContentReportStatus, string> = {
  open: 'باز',
  resolved: 'رسیدگی‌شده',
  dismissed: 'ردشده',
}

export const STATUS_TONE: Record<ContentReportStatus, BadgeTone> = {
  open: 'warning',
  resolved: 'success',
  dismissed: 'muted',
}

export const CONTENT_REPORT_COLUMNS = [
  { key: 'محتوا', label: 'محتوا' },
  { key: 'دلیل', label: 'دلیل' },
  { key: 'گزارش‌ها', label: 'گزارش‌ها' },
  { key: 'توضیح / گزارش‌دهنده', label: 'توضیح / گزارش‌دهنده' },
  { key: 'وضعیت', label: 'وضعیت' },
  { key: 'actions', label: '' },
]

export function formatReportAge(hours: number) {
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}
