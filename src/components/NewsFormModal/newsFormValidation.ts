import type { FieldErrors, NewsStatus } from '@/types'
import { safeHttpUrl } from '@/utils/safeUrl'

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const NEWS_STATUS_OPTIONS: Array<{ value: NewsStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending', label: 'در انتظار بازبینی' },
  { value: 'published', label: 'منتشرشده' },
  { value: 'rejected', label: 'ردشده' },
  { value: 'archived', label: 'آرشیو' },
]

/** تاریخ ISO → مقدار input datetime-local در وقت محلی. */
export function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export interface NewsFormValues {
  title: string
  slug: string
  categorySlug: string
  summary: string
  titleSv: string
  excerptSv: string
  bodySv: string
  body: string
  sourceUrl: string
  readingTime: string
  coverImageUrl: string
  imageAlt: string
  status: NewsStatus
}

export function validateNewsForm(values: NewsFormValues): FieldErrors {
  const nextErrors: FieldErrors = {}
  const trimmedTitle = values.title.trim()
  const trimmedSlug = values.slug.trim().toLowerCase()
  const trimmedSummary = values.summary.trim()
  const trimmedTitleSv = values.titleSv.trim()
  const trimmedExcerptSv = values.excerptSv.trim()
  const trimmedBodySv = values.bodySv.trim()
  const trimmedSourceUrl = values.sourceUrl.trim()
  const readingValue = values.readingTime.trim()

  if (trimmedTitle.length < 5) nextErrors.title = 'عنوان باید حداقل ۵ نویسه باشد'
  if (trimmedTitle.length > 200) nextErrors.title = 'عنوان حداکثر ۲۰۰ نویسه است'
  if (!values.categorySlug) nextErrors.categorySlug = 'دسته خبر را انتخاب کنید'
  if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
    nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
  }
  if (trimmedSummary.length > 500) nextErrors.summary = 'خلاصه حداکثر ۵۰۰ نویسه است'
  if (trimmedTitleSv.length > 200) nextErrors.titleSv = 'عنوان سوئدی حداکثر ۲۰۰ نویسه است'
  if (trimmedExcerptSv.length > 500) nextErrors.excerptSv = 'خلاصهٔ سوئدی حداکثر ۵۰۰ نویسه است'
  if (trimmedBodySv.length > 20000) nextErrors.bodySv = 'متن سوئدی حداکثر ۲۰۰۰۰ نویسه است'
  if (values.body.trim().length > 20000) nextErrors.body = 'متن خبر حداکثر ۲۰۰۰۰ نویسه است'
  if (trimmedSourceUrl && !safeHttpUrl(trimmedSourceUrl)) {
    nextErrors.sourceUrl = 'نشانی منبع باید با http:// یا https:// شروع شود'
  }
  if (readingValue) {
    const minutes = Number(readingValue)
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
      nextErrors.readingTime = 'زمان مطالعه باید عددی بین ۱ تا ۱۲۰ دقیقه باشد'
    }
  }
  if (values.status === 'published' && !trimmedSummary) {
    nextErrors.summary = 'برای انتشار، خلاصه خبر را وارد کنید'
  }
  if (values.status === 'published' && !values.body.trim()) {
    nextErrors.body = 'برای انتشار، متن خبر را وارد کنید'
  }
  if (values.coverImageUrl.trim() && !values.imageAlt.trim()) {
    nextErrors.imageAlt = 'برای تصویر کاور، توضیح تصویر را بنویسید'
  }
  if (values.imageAlt.trim().length > 200) {
    nextErrors.imageAlt = 'توضیح تصویر حداکثر ۲۰۰ نویسه است'
  }

  return nextErrors
}
