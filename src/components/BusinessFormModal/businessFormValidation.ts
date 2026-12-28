import type { FieldErrors } from '@/types'
import { safeHttpUrl } from '@/utils/safeUrl'

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^[+0-9()\-\s]{3,40}$/
const UPLOADED_LOGO_PATTERN = /^\/api\/media\/businesses\/[0-9a-f-]+\.(png|jpg|webp)$/i

export interface BusinessFormValues {
  name: string
  slug: string
  categoryId: string
  tagline: string
  description: string
  contactEmail: string
  contactPhone: string
  websiteUrl: string
  logoUrl: string
}

export function validateBusinessForm(values: BusinessFormValues): FieldErrors {
  const nextErrors: FieldErrors = {}
  const trimmedName = values.name.trim()
  const trimmedSlug = values.slug.trim()
  const trimmedTagline = values.tagline.trim()
  const trimmedEmail = values.contactEmail.trim()
  const trimmedPhone = values.contactPhone.trim()
  const trimmedWebsite = values.websiteUrl.trim()
  const trimmedLogo = values.logoUrl.trim()

  if (trimmedName.length < 2) nextErrors.name = 'نام کسب‌وکار باید حداقل ۲ نویسه باشد'
  if (!values.categoryId) nextErrors.categoryId = 'دسته کسب‌وکار را انتخاب کنید'
  if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
    nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
  }
  if (trimmedTagline.length > 160) nextErrors.tagline = 'حداکثر ۱۶۰ نویسه مجاز است'
  if (values.description.length > 5000) nextErrors.description = 'حداکثر ۵۰۰۰ نویسه مجاز است'
  if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) nextErrors.contactEmail = 'ایمیل معتبر نیست'
  if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) nextErrors.contactPhone = 'شماره تلفن معتبر نیست'
  if (trimmedWebsite && !safeHttpUrl(trimmedWebsite)) {
    nextErrors.websiteUrl = 'نشانی باید با http:// یا https:// شروع شود'
  }
  if (trimmedLogo && !safeHttpUrl(trimmedLogo) && !UPLOADED_LOGO_PATTERN.test(trimmedLogo)) {
    nextErrors.logoUrl = 'نشانی لوگو باید با http:// یا https:// شروع شود یا فایل آپلودشده باشد'
  }

  return nextErrors
}
