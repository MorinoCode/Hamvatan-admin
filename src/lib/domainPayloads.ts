import type {
  AdminBusinessPayload,
  AdminClassifiedPayload,
  AdminJobPayload,
  AdminNewsPayload,
  ClassifiedPriceType,
  ClassifiedStatus,
  JobEmploymentType,
  JobSalaryPeriod,
  JobStatus,
  NewsStatus,
} from '@/types'

// سازندهٔ بدنهٔ درخواست‌های پنل برای چهار دامنهٔ محتوایی.
//
// فرم‌ها قبلاً بدنه را درون handleSubmit می‌ساختند و هیچ تستی آن شکل را نمی‌سنجید؛
// باگ «۴۲۲ بدون فیلد» نتیجهٔ همین بود. حالا ساخت بدنه یک تابع خالص است و
// shared/domainPayloads.mjs همان بدنه را به‌عنوان قرارداد نگه می‌دارد:
//   • adminpanel/src/test/domainPayloadContract.test.ts — خروجی این توابع را با
//     fixture مقایسه می‌کند (شامل تفاوت رشتهٔ خالی و null).
//   • backend/test/domainPayloadContract.test.mjs — همان بدنه را روی سرور اجرا
//     می‌کند و باید ۲۰۰/۲۰۱ بگیرد.
//
// قاعدهٔ مشترک: فیلد اختیاریِ خالی در پنل به null تبدیل می‌شود، نه ''، مگر جایی که
// ستون متنیِ الزامیِ فرم است (مثل summary/tagline/description) و سرور هم رشتهٔ
// خالی را ذخیره می‌کند.

const trim = (value: string) => value.trim()
const trimmedOrNull = (value: string) => trim(value) || null
const toIso = (value: string) => (value ? new Date(value).toISOString() : null)

export interface NewsFormValues {
  title: string
  slug: string
  categorySlug: string
  sourceSlug: string
  sourceUrl: string
  summary: string
  titleSv: string
  excerptSv: string
  bodySv: string
  body: string
  coverImageUrl: string
  imageAlt: string
  readingTime: string
  status: NewsStatus
  publishedAt: string
}

export function buildNewsPayload(values: NewsFormValues): AdminNewsPayload {
  const coverImageUrl = trim(values.coverImageUrl)
  return {
    title: trim(values.title),
    // نشانی دستی همیشه کوچک‌حرف ذخیره می‌شود تا با یونیکد/حالت یکسان بماند.
    slug: trim(values.slug).toLowerCase(),
    categorySlug: values.categorySlug,
    sourceSlug: values.sourceSlug || null,
    sourceUrl: trimmedOrNull(values.sourceUrl),
    summary: trim(values.summary),
    titleSv: trimmedOrNull(values.titleSv),
    excerptSv: trimmedOrNull(values.excerptSv),
    bodySv: trimmedOrNull(values.bodySv),
    body: trim(values.body),
    // خالی یعنی «بدون تصویر»؛ سرور null را همان‌جا ذخیره می‌کند.
    coverImageUrl: coverImageUrl || null,
    // کاور بدون alt در اعتبارسنجی رد می‌شود؛ پس alt فقط با کاور معنا دارد.
    imageAlt: coverImageUrl ? trim(values.imageAlt) : null,
    readingTime: trim(values.readingTime) ? Number(values.readingTime) : null,
    status: values.status,
    publishedAt: toIso(values.publishedAt),
  }
}

export interface JobFormValues {
  title: string
  slug: string
  categorySlug: string
  citySlug: string
  employmentType: JobEmploymentType
  companyName: string
  description: string
  isRemote: boolean
  salaryMin: string
  salaryMax: string
  salaryCurrency: string
  salaryPeriod: JobSalaryPeriod | ''
  contactEmail: string
  contactPhone?: string
  applyUrl: string
  status: JobStatus
  publishedAt: string
  expiresAt: string
}

export function buildJobPayload(values: JobFormValues): AdminJobPayload {
  return {
    title: trim(values.title),
    slug: trim(values.slug).toLowerCase(),
    categorySlug: values.categorySlug,
    citySlug: values.citySlug || null,
    employmentType: values.employmentType,
    companyName: trim(values.companyName),
    description: trim(values.description),
    isRemote: values.isRemote,
    salaryMin: trim(values.salaryMin) === '' ? null : Number(values.salaryMin),
    salaryMax: trim(values.salaryMax) === '' ? null : Number(values.salaryMax),
    salaryCurrency: trim(values.salaryCurrency).toUpperCase(),
    salaryPeriod: values.salaryPeriod || null,
    contactEmail: trimmedOrNull(values.contactEmail),
    contactPhone: trimmedOrNull(values.contactPhone ?? ''),
    applyUrl: trimmedOrNull(values.applyUrl),
    status: values.status,
    publishedAt: toIso(values.publishedAt),
    expiresAt: toIso(values.expiresAt),
  }
}

export interface BusinessFormValues {
  name: string
  slug: string
  categoryId: string
  cityId: string
  tagline: string
  description: string
  contactEmail: string
  contactPhone: string
  websiteUrl: string
  logoUrl: string
  isPublished: boolean
}

export function buildBusinessPayload(values: BusinessFormValues): AdminBusinessPayload {
  return {
    name: trim(values.name),
    slug: trim(values.slug),
    categoryId: values.categoryId,
    cityId: values.cityId || null,
    tagline: trim(values.tagline),
    description: trim(values.description),
    contactEmail: trimmedOrNull(values.contactEmail),
    contactPhone: trimmedOrNull(values.contactPhone),
    websiteUrl: trimmedOrNull(values.websiteUrl),
    logoUrl: trimmedOrNull(values.logoUrl),
    isPublished: values.isPublished,
  }
}

export interface ClassifiedFormValues {
  title: string
  slug: string
  categorySlug: string
  citySlug: string
  description: string
  priceType: ClassifiedPriceType
  priceAmount: string
  currency: string
  contactName: string
  contactEmail: string
  contactPhone: string
  status: ClassifiedStatus
  publishedAt: string
  expiresAt: string
}

export function buildClassifiedPayload(values: ClassifiedFormValues): AdminClassifiedPayload {
  return {
    title: trim(values.title),
    slug: trim(values.slug).toLowerCase(),
    categorySlug: values.categorySlug,
    citySlug: values.citySlug || null,
    description: trim(values.description),
    priceType: values.priceType,
    priceAmount: trim(values.priceAmount) === '' ? null : Number(values.priceAmount),
    currency: trim(values.currency).toUpperCase(),
    contactName: trimmedOrNull(values.contactName),
    contactEmail: trimmedOrNull(values.contactEmail),
    contactPhone: trimmedOrNull(values.contactPhone),
    status: values.status,
    publishedAt: toIso(values.publishedAt),
    expiresAt: toIso(values.expiresAt),
  }
}
