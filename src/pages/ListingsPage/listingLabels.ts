import type { BadgeTone } from '@/constants/ads'
import type { AdminListing, ListingKind, ListingStatus } from '@/types'
import { formatNumber } from '@/utils/format'

export const KIND_LABELS: Record<ListingKind, string> = {
  classified: 'متفرقه',
  job: 'کاری',
}

export const STATUS_LABELS: Record<ListingStatus, string> = {
  draft: 'پیش‌نویس',
  pending_review: 'در انتظار بازبینی',
  active: 'منتشرشده',
  paused: 'متوقف',
  expired: 'منقضی',
  rejected: 'ردشده',
}

export const STATUS_TONE: Record<ListingStatus, BadgeTone> = {
  draft: 'muted',
  pending_review: 'warning',
  active: 'success',
  paused: 'info',
  expired: 'muted',
  rejected: 'danger',
}

export const REJECTION_REASONS = [
  { value: 'incomplete', label: 'اطلاعات ناقص' },
  { value: 'incompatible', label: 'ناسازگار با دسته' },
  { value: 'prohibited', label: 'محتوای غیرمجاز' },
  { value: 'duplicate', label: 'تکراری' },
  { value: 'other', label: 'سایر' },
]

export function ageLabel(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000))
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}

export function priceLabel(item: AdminListing) {
  if (item.kind === 'job') {
    if (item.salaryMin === null && item.salaryMax === null) return 'حقوق توافقی'
    const min = item.salaryMin === null ? null : formatNumber(item.salaryMin)
    const max = item.salaryMax === null ? null : formatNumber(item.salaryMax)
    if (min && max) return `${min}–${max} SEK`
    return `${min ?? max} SEK`
  }
  if (item.priceType === 'free') return 'رایگان'
  if (item.priceType === 'negotiable' || item.priceAmount === null) return 'توافقی'
  return `${formatNumber(item.priceAmount)} SEK`
}

/** اعتبارسنجی سمت کلاینت دقیقاً همان قواعد سرور را آینه می‌کند. */
export function validateNote(note: string) {
  if (!note.trim()) return 'دلیل رد را برای آگهی‌دهنده بنویسید'
  if (note.trim().length > 500) return 'توضیح حداکثر ۵۰۰ نویسه است'
  return ''
}

export function validateDuration(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 90) return 'مدت انتشار باید بین ۱ تا ۹۰ روز باشد'
  return ''
}
