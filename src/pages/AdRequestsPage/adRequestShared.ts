import { AD_TYPE } from '@/constants/ads'
import type { AdminAdRequest, AdRequestContentPayload } from '@/types'
import { formatNumber } from '@/utils/format'

// سقف عملیات گروهی (هم‌راستا با قرارداد API: حداکثر ۵۰ ردیف).
export const BULK_MAX_ROWS = 50

export const REJECTION_REASONS = [
  { value: 'incomplete', label: 'اطلاعات ناقص' },
  { value: 'incompatible', label: 'ناسازگار با جایگاه' },
  { value: 'prohibited', label: 'محتوای غیرمجاز' },
  { value: 'duplicate', label: 'تکراری' },
  { value: 'other', label: 'سایر' },
]

/**
 * قالب پیشنهادی توضیح برای هر دلیل رد؛ فقط وقتی کادر توضیح خالی است پر می‌شود
 * تا متن تایپ‌شدهٔ اپراتور پاک نشود. متن نهایی قابل ویرایش است.
 */
export const REJECTION_NOTE_TEMPLATES: Record<string, string> = {
  incomplete: 'برای بررسی، لطفاً اندازهٔ تصویر و نشانی مقصد آگهی را بفرستید.',
  incompatible: 'قالب انتخابی با این جایگاه سازگار نیست؛ اجازه دهید جایگاه مناسب را پیشنهاد کنیم.',
  prohibited: 'محتوای این آگهی با قواعد انتشار هم‌خوان نیست.',
  duplicate: 'این درخواست تکراری ثبت شده است؛ درخواست اصلی همین فرستنده در حال بررسی است.',
  other: 'برای بررسی دقیق‌تر به اطلاعات بیشتری نیاز داریم.',
}

/** برچسب فارسی فیلدهای پاسخ ۴۲۲ تا کنار پیام کلی، فیلد مشکل‌دار روشن باشد. */
export const AD_REQUEST_FIELD_LABELS: Record<string, string> = {
  note: 'توضیح',
  reason: 'دلیل رد',
  startsAt: 'شروع انتشار',
  durationDays: 'مدت کمپین',
  agreedAmount: 'مبلغ توافق‌شده',
  replaceCreativeId: 'آگهی جایگزین',
  version: 'نسخه',
  advertiserName: 'نام برند',
  contactName: 'نام تماس',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  placementCode: 'جایگاه',
  type: 'قالب',
  title: 'عنوان',
  description: 'توضیح آگهی',
  imageUrl: 'تصویر',
  imageWidth: 'عرض تصویر',
  imageHeight: 'ارتفاع تصویر',
  targetUrl: 'نشانی مقصد',
  ctaLabel: 'متن دکمه',
}

export type ContentForm = Omit<AdRequestContentPayload, 'version'>

export function contentFrom(item: AdminAdRequest): ContentForm {
  return {
    advertiserName: item.advertiserName,
    contactName: item.contactName,
    contactEmail: item.contactEmail,
    contactPhone: item.contactPhone,
    message: item.message,
    placementCode: item.placement ?? '',
    type: item.type ?? AD_TYPE.BANNER,
    title: item.title,
    description: item.description,
    sponsor: item.sponsor,
    imageUrl: item.imageUrl || null,
    imageWidth: item.imageWidth,
    imageHeight: item.imageHeight,
    targetUrl: item.targetUrl ?? '',
    ctaLabel: item.ctaLabel,
  }
}

export function ageLabel(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000))
  if (hours < 24) return `${formatNumber(hours)} ساعت`
  return `${formatNumber(Math.floor(hours / 24))} روز`
}

/** ردیفی که هنوز قابل بازبینی است (انتخاب گروهی و دکمه‌های اقدام فقط برای همین‌هاست). */
export const isOpenRequest = (item: AdminAdRequest) => ['pending', 'needs_info'].includes(item.status)
