// برچسب فارسی فیلدهای پاسخ ۴۲۲ برای خلاصهٔ خطای فرم‌ها.
//
// فرم‌ها خطای هر فیلد را کنار همان ورودی نشان می‌دهند؛ این نگاشت برای فیلدهایی
// است که ورودی مستقیم ندارند (version، فیلدهای رابطه‌ای، فیلدهایی که بعداً به
// اسکیما اضافه می‌شوند) و باید در خلاصهٔ بالای فرم دیده شوند، نه پنهان بمانند.

// فیلدهای مشترک همهٔ اسکیماها (توکن هم‌زمانی و وضعیت).
const COMMON = { status: 'وضعیت', version: 'نسخه' }

export const NEWS_FIELD_LABELS: Record<string, string> = {
  title: 'عنوان خبر',
  slug: 'نشانی خبر',
  categorySlug: 'دسته خبر',
  sourceSlug: 'منبع خبر',
  sourceUrl: 'نشانی منبع',
  summary: 'خلاصه',
  body: 'متن خبر',
  coverImageUrl: 'تصویر کاور',
  imageAlt: 'متن جانشین تصویر',
  readingTime: 'زمان مطالعه',
  publishedAt: 'زمان انتشار',
  isPublished: 'انتشار',
  ...COMMON,
}

export const JOB_FIELD_LABELS: Record<string, string> = {
  title: 'عنوان آگهی',
  slug: 'نشانی آگهی',
  categorySlug: 'دسته شغلی',
  citySlug: 'شهر',
  employmentType: 'نوع همکاری',
  companyName: 'نام شرکت',
  description: 'شرح شغل',
  salaryMin: 'حداقل حقوق',
  salaryMax: 'حداکثر حقوق',
  salaryCurrency: 'کد ارز',
  salaryPeriod: 'دورهٔ پرداخت',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  applyUrl: 'نشانی درخواست',
  isRemote: 'دورکاری',
  publishedAt: 'زمان انتشار',
  expiresAt: 'انقضای آگهی',
  ...COMMON,
}

export const BUSINESS_FIELD_LABELS: Record<string, string> = {
  name: 'نام کسب‌وکار',
  slug: 'نشانی کسب‌وکار',
  categoryId: 'دسته کسب‌وکار',
  cityId: 'شهر',
  tagline: 'شعار',
  description: 'توضیحات',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  websiteUrl: 'نشانی وب‌سایت',
  logoUrl: 'لوگو',
  isPublished: 'انتشار',
  ...COMMON,
}

export const CLASSIFIED_FIELD_LABELS: Record<string, string> = {
  title: 'عنوان آگهی',
  slug: 'نشانی آگهی',
  categorySlug: 'دسته آگهی',
  citySlug: 'شهر',
  description: 'توضیحات',
  priceType: 'نوع قیمت',
  priceAmount: 'قیمت',
  currency: 'کد ارز',
  contactName: 'نام تماس',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  publishedAt: 'زمان انتشار',
  expiresAt: 'انقضای آگهی',
  ...COMMON,
}

export const AD_FIELD_LABELS: Record<string, string> = {
  advertiserId: 'آگهی‌دهنده',
  campaignId: 'کمپین',
  placement: 'جایگاه',
  type: 'قالب',
  title: 'عنوان آگهی',
  description: 'توضیحات',
  sponsor: 'حامی',
  imageUrl: 'تصویر آگهی',
  imageWidth: 'عرض تصویر',
  imageHeight: 'ارتفاع تصویر',
  targetUrl: 'نشانی مقصد',
  ctaLabel: 'متن دکمه',
  priority: 'اولویت',
  startsAt: 'شروع نمایش',
  endsAt: 'پایان نمایش',
  isActive: 'فعال',
  ...COMMON,
}

export const CAMPAIGN_FIELD_LABELS: Record<string, string> = {
  advertiserId: 'آگهی‌دهنده',
  name: 'نام کمپین',
  status: 'وضعیت کمپین',
  startsAt: 'شروع کمپین',
  endsAt: 'پایان کمپین',
  budgetTotal: 'بودجه',
}

export const ADVERTISER_FIELD_LABELS: Record<string, string> = {
  name: 'نام آگهی‌دهنده',
  contactName: 'نام تماس',
  contactEmail: 'ایمیل تماس',
  contactPhone: 'تلفن تماس',
  websiteUrl: 'نشانی وب‌سایت',
  notes: 'یادداشت',
}

export const LISTING_FIELD_LABELS: Record<string, string> = {
  durationDays: 'مدت انتشار',
  reason: 'دلیل رد',
  note: 'توضیح',
  ...COMMON,
}
