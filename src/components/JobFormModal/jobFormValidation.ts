import type {
  FieldErrors,
  JobEmploymentType,
  JobSalaryPeriod,
  JobStatus,
} from '@/types'

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const URL_PATTERN = /^https?:\/\/[^\s]+$/i
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const JOB_STATUS_OPTIONS: Array<{ value: JobStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

export const JOB_TYPE_OPTIONS: Array<{ value: JobEmploymentType; label: string }> = [
  { value: 'full-time', label: 'تمام‌وقت' },
  { value: 'part-time', label: 'پاره‌وقت' },
  { value: 'remote', label: 'دورکاری' },
  { value: 'internship', label: 'کارآموزی' },
  { value: 'temporary', label: 'موقت' },
]

export const JOB_PERIOD_OPTIONS: Array<{ value: JobSalaryPeriod; label: string }> = [
  { value: 'hour', label: 'در ساعت' },
  { value: 'month', label: 'در ماه' },
  { value: 'year', label: 'در سال' },
  { value: 'total', label: 'کل مبلغ' },
]

/** تاریخ ISO → مقدار input datetime-local در وقت محلی. */
export function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export interface JobFormValues {
  title: string
  slug: string
  categorySlug: string
  companyName: string
  description: string
  salaryMin: string
  salaryMax: string
  salaryCurrency: string
  contactEmail: string
  contactPhone: string
  applyUrl: string
  status: JobStatus
  publishedAt: string
  expiresAt: string
}

export function validateJobForm(values: JobFormValues): FieldErrors {
  const nextErrors: FieldErrors = {}
  const trimmedTitle = values.title.trim()
  const trimmedSlug = values.slug.trim().toLowerCase()
  const trimmedCompany = values.companyName.trim()
  const trimmedDescription = values.description.trim()
  const trimmedEmail = values.contactEmail.trim()
  const trimmedPhone = values.contactPhone.trim()
  const trimmedApplyUrl = values.applyUrl.trim()
  const trimmedCurrency = values.salaryCurrency.trim().toUpperCase()

  if (trimmedTitle.length < 3) nextErrors.title = 'عنوان باید حداقل ۳ نویسه باشد'
  if (trimmedTitle.length > 120) nextErrors.title = 'عنوان حداکثر ۱۲۰ نویسه است'
  if (!values.categorySlug) nextErrors.categorySlug = 'دسته شغلی را انتخاب کنید'
  if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
    nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
  }
  if (trimmedCompany.length < 2) nextErrors.companyName = 'نام کارفرما را وارد کنید'
  if (trimmedDescription.length < 10) nextErrors.description = 'توضیحات باید حداقل ۱۰ نویسه باشد'
  if (trimmedDescription.length > 20000) nextErrors.description = 'توضیحات حداکثر ۲۰۰۰۰ نویسه است'
  if (!/^[A-Z]{3}$/.test(trimmedCurrency)) nextErrors.salaryCurrency = 'کد ارز باید سه حرف باشد'

  const minValue = values.salaryMin.trim() === '' ? null : Number(values.salaryMin)
  const maxValue = values.salaryMax.trim() === '' ? null : Number(values.salaryMax)
  if (minValue !== null && (!Number.isFinite(minValue) || minValue < 0)) {
    nextErrors.salaryMin = 'حداقل حقوق باید عددی نامنفی باشد'
  }
  if (maxValue !== null && (!Number.isFinite(maxValue) || maxValue < 0)) {
    nextErrors.salaryMax = 'حداکثر حقوق باید عددی نامنفی باشد'
  }
  if (minValue !== null && maxValue !== null && minValue > maxValue) {
    nextErrors.salaryMin = 'حداقل حقوق نباید بیشتر از حداکثر باشد'
  }

  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
    nextErrors.contactEmail = 'ایمیل معتبر نیست'
  }
  if (trimmedApplyUrl && !URL_PATTERN.test(trimmedApplyUrl)) {
    nextErrors.applyUrl = 'نشانی درخواست باید با http:// یا https:// شروع شود'
  }
  if (values.status !== 'draft' && !trimmedEmail && !trimmedPhone && !trimmedApplyUrl) {
    nextErrors.contactEmail = 'برای انتشار، ایمیل تماس، شماره تماس یا نشانی درخواست را وارد کنید'
  }
  if (values.publishedAt && values.expiresAt && new Date(values.expiresAt) <= new Date(values.publishedAt)) {
    nextErrors.expiresAt = 'تاریخ انقضا باید بعد از تاریخ انتشار باشد'
  }

  return nextErrors
}
