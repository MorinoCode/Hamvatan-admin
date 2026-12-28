import type { ClassifiedPriceType, ClassifiedStatus, FieldErrors } from '@/types'

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const CLASSIFIED_STATUS_OPTIONS: Array<{ value: ClassifiedStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

export const CLASSIFIED_PRICE_TYPE_OPTIONS: Array<{ value: ClassifiedPriceType; label: string }> = [
  { value: 'fixed', label: 'قیمت ثابت' },
  { value: 'negotiable', label: 'توافقی' },
  { value: 'free', label: 'رایگان' },
  { value: 'per_month', label: 'ماهانه' },
]

/** تاریخ ISO → مقدار input datetime-local در وقت محلی. */
export function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export interface ClassifiedFormValues {
  title: string
  slug: string
  categorySlug: string
  description: string
  priceType: ClassifiedPriceType
  priceAmount: string
  currency: string
  contactEmail: string
  contactPhone: string
  status: ClassifiedStatus
  publishedAt: string
  expiresAt: string
}

export function validateClassifiedForm(values: ClassifiedFormValues): FieldErrors {
  const nextErrors: FieldErrors = {}
  const trimmedTitle = values.title.trim()
  const trimmedSlug = values.slug.trim().toLowerCase()
  const trimmedDescription = values.description.trim()
  const trimmedCurrency = values.currency.trim().toUpperCase()
  const trimmedEmail = values.contactEmail.trim()
  const trimmedPhone = values.contactPhone.trim()

  if (trimmedTitle.length < 3) nextErrors.title = 'عنوان باید حداقل ۳ نویسه باشد'
  if (trimmedTitle.length > 120) nextErrors.title = 'عنوان حداکثر ۱۲۰ نویسه است'
  if (!values.categorySlug) nextErrors.categorySlug = 'دسته آگهی را انتخاب کنید'
  if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
    nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
  }
  if (trimmedDescription.length < 10) nextErrors.description = 'توضیحات باید حداقل ۱۰ نویسه باشد'
  if (trimmedDescription.length > 20000) nextErrors.description = 'توضیحات حداکثر ۲۰۰۰۰ نویسه است'
  if (!/^[A-Z]{3}$/.test(trimmedCurrency)) nextErrors.currency = 'کد ارز باید سه حرف باشد'

  const amountValue = values.priceAmount.trim() === '' ? null : Number(values.priceAmount)
  if (amountValue !== null && (!Number.isFinite(amountValue) || amountValue < 0)) {
    nextErrors.priceAmount = 'مبلغ باید عددی نامنفی باشد'
  }
  if ((values.priceType === 'fixed' || values.priceType === 'per_month') && amountValue === null) {
    nextErrors.priceAmount = 'برای این نوع قیمت، مبلغ را وارد کنید'
  }

  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
    nextErrors.contactEmail = 'ایمیل معتبر نیست'
  }
  if (values.status !== 'draft' && !trimmedEmail && !trimmedPhone) {
    nextErrors.contactEmail = 'برای انتشار، ایمیل یا شماره تماس را وارد کنید'
  }
  if (values.publishedAt && values.expiresAt && new Date(values.expiresAt) <= new Date(values.publishedAt)) {
    nextErrors.expiresAt = 'تاریخ انقضا باید بعد از تاریخ انتشار باشد'
  }

  return nextErrors
}
