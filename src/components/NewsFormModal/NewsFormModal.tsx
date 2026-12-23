import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { NEWS_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildNewsPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateNews, useUpdateNews } from '@/hooks/useAdminNews'
import { AD_IMAGE_ACCEPT, AD_IMAGE_MAX_BYTES, hasValidImageMagic } from '@/lib/creativeImage'
import { ApiError } from '@/services/apiClient'
import { uploadNewsImage } from '@/services/adminService'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'
import './NewsFormModal.css'
import type {
  AdminNews,
  AdminNewsOptions,
  FieldErrors,
  NewsStatus,
} from '@/types'

interface NewsFormModalProps {
  open: boolean
  item: AdminNews | null
  options: AdminNewsOptions
  onClose: () => void
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

// همان فهرست/سقف مشترک پنل؛ جزئیات اعتبارسنجی بایت از creativeImage می‌آید.
const COVER_ACCEPT = AD_IMAGE_ACCEPT.split(',')
const COVER_MAX_BYTES = AD_IMAGE_MAX_BYTES
// همان کف سرور: کاور در og:image/twitter:image و image sitemap هم می‌رود، پس
// عرض کمتر از این هم در کارت شبکه‌های اجتماعی و هم در نتایج تصویری کم‌ارزش است.
const COVER_MIN_WIDTH = 1200

/** عرض واقعی فایل قبل از آپلود؛ اگر مرورگر نتواند بخواند، سرور تصمیم می‌گیرد. */
async function imageWidth(file: File): Promise<number | null> {
  if (typeof createImageBitmap !== 'function') return null
  try {
    const bitmap = await createImageBitmap(file)
    const { width } = bitmap
    bitmap.close?.()
    return width
  } catch {
    return null
  }
}

const STATUS_OPTIONS: Array<{ value: NewsStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending', label: 'در انتظار بازبینی' },
  { value: 'published', label: 'منتشرشده' },
  { value: 'rejected', label: 'ردشده' },
  { value: 'archived', label: 'آرشیو' },
]

/** تاریخ ISO → مقدار input datetime-local در وقت محلی. */
function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * فرم فقط هنگام باز بودن سوار می‌شود؛ مقدار اولیه از خبر (ویرایش) یا خالی
 * (خبر جدید) گرفته می‌شود و همگام‌سازی جداگانه لازم نیست.
 */
export default function NewsFormModal({ open, ...rest }: NewsFormModalProps) {
  if (!open) return null
  return <NewsForm {...rest} />
}

function NewsForm({
  item,
  options,
  onClose,
}: Omit<NewsFormModalProps, 'open'>) {
  const createNews = useCreateNews()
  const updateNews = useUpdateNews()

  const [title, setTitle] = useState(item?.title ?? '')
  const [slug, setSlug] = useState(item?.slug ?? '')
  const [categorySlug, setCategorySlug] = useState(
    item?.categorySlug ?? options.categories[0]?.slug ?? '',
  )
  const [sourceSlug, setSourceSlug] = useState(item?.sourceSlug ?? '')
  const [sourceUrl, setSourceUrl] = useState(item?.sourceUrl ?? '')
  const [summary, setSummary] = useState(item?.summary ?? '')
  // اختیاری: فقط وقتی هر سه پر باشند نسخهٔ /news/<slug>/sv و ردیف دوم sitemap
  // ساخته می‌شود. متن سوئدی هم لازم است، چون /sv بدون بدنهٔ سوئدی همان صفحهٔ
  // فارسی است و ایندکس نمی‌شود.
  const [titleSv, setTitleSv] = useState(item?.titleSv ?? '')
  const [excerptSv, setExcerptSv] = useState(item?.excerptSv ?? '')
  const [bodySv, setBodySv] = useState(item?.bodySv ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [readingTime, setReadingTime] = useState(
    item?.readingTime === null || item?.readingTime === undefined ? '' : String(item.readingTime),
  )
  // تصویر منتخب: همان URL هم‌مبدأ آپلودشده که در cover_image_url ذخیره می‌شود.
  // متن جانشین جدا ذخیره می‌شود و با بودن تصویر الزامی است.
  const [coverImageUrl, setCoverImageUrl] = useState(item?.coverImageUrl ?? '')
  const [imageAlt, setImageAlt] = useState(item?.imageAlt ?? '')
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<NewsStatus>(item?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(toLocalInput(item?.publishedAt ?? null))
  const [sendPush, setSendPush] = useState(false)
  const [pushScope, setPushScope] = useState<'category' | 'urgent'>('category')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا خبر ویرایشی
  // از قبل مقدار دارد (نشانی و تاریخ انتشار همیشه پر هستند، پس شمرده نمی‌شوند).
  const advancedOpen =
    ['slug', 'sourceSlug', 'readingTime', 'sourceUrl', 'imageAlt', 'titleSv', 'excerptSv', 'bodySv', 'publishedAt'].some(
      (key) => Boolean(fieldErrors[key]),
    ) ||
    Boolean(
      item &&
        (item.sourceSlug ||
          item.sourceUrl ||
          item.readingTime != null ||
          item.imageAlt ||
          item.titleSv ||
          item.excerptSv ||
          item.bodySv),
    )

  // نیمه‌ترجمه ذخیره می‌شود ولی تا کامل نشدن، نسخهٔ سوئدی/alternate ساخته نمی‌شود.
  const swedishParts = [titleSv, excerptSv, bodySv].map((value) => value.trim().length > 0)
  const swedishFilled = swedishParts.filter(Boolean).length
  const swedishIncomplete = swedishFilled > 0 && swedishFilled < swedishParts.length

  const uploadCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // ورودی پس از هر انتخاب خالی می‌شود تا انتخاب دوبارهٔ همان فایل هم رویداد بدهد.
    event.target.value = ''
    if (!file) return

    if (!COVER_ACCEPT.includes(file.type)) {
      setCoverError('فقط تصویر PNG، JPEG یا WebP مجاز است')
      return
    }
    if (file.size > COVER_MAX_BYTES) {
      setCoverError('حجم تصویر بیشتر از ۲ مگابایت است')
      return
    }
    if (!(await hasValidImageMagic(file))) {
      setCoverError('محتوای فایل با نوع تصویر PNG، JPEG یا WebP هم‌خوانی ندارد')
      return
    }
    const width = await imageWidth(file)
    if (width !== null && width < COVER_MIN_WIDTH) {
      setCoverError(`عرض تصویر باید حداقل ${COVER_MIN_WIDTH} پیکسل باشد (این تصویر ${width} پیکسل است)`)
      return
    }

    setCoverError(null)
    setCoverUploading(true)
    try {
      const uploaded = await uploadNewsImage(file)
      setCoverImageUrl(uploaded.url)
      clearError('coverImageUrl')
    } catch (uploadError) {
      setCoverError((uploadError as Error).message)
    } finally {
      setCoverUploading(false)
    }
  }

  const isEditing = Boolean(item)
  const pending = createNews.isPending || updateNews.isPending
  const error = createNews.error ?? updateNews.error

  const clearError = (key: string) => {
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    const trimmedTitle = title.trim()
    const trimmedSlug = slug.trim().toLowerCase()
    const trimmedSummary = summary.trim()
    const trimmedTitleSv = titleSv.trim()
    const trimmedExcerptSv = excerptSv.trim()
    const trimmedBodySv = bodySv.trim()
    const trimmedSourceUrl = sourceUrl.trim()
    const readingValue = readingTime.trim()

    if (trimmedTitle.length < 5) nextErrors.title = 'عنوان باید حداقل ۵ نویسه باشد'
    if (trimmedTitle.length > 200) nextErrors.title = 'عنوان حداکثر ۲۰۰ نویسه است'
    if (!categorySlug) nextErrors.categorySlug = 'دسته خبر را انتخاب کنید'
    if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
      nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
    }
    if (trimmedSummary.length > 500) nextErrors.summary = 'خلاصه حداکثر ۵۰۰ نویسه است'
    if (trimmedTitleSv.length > 200) nextErrors.titleSv = 'عنوان سوئدی حداکثر ۲۰۰ نویسه است'
    if (trimmedExcerptSv.length > 500) nextErrors.excerptSv = 'خلاصهٔ سوئدی حداکثر ۵۰۰ نویسه است'
    if (trimmedBodySv.length > 20000) nextErrors.bodySv = 'متن سوئدی حداکثر ۲۰۰۰۰ نویسه است'
    // نیمه‌ترجمه مسدود نمی‌شود (ویرایش دو مرحله‌ای عادی است)؛ فقط هشدار داده می‌شود.
    // قاعدهٔ «هر دو یا هیچ‌کدام» در newsLocale/SSR اعمال می‌شود، نه در ذخیره‌سازی.
    if (body.trim().length > 20000) nextErrors.body = 'متن خبر حداکثر ۲۰۰۰۰ نویسه است'
    if (trimmedSourceUrl && !safeHttpUrl(trimmedSourceUrl)) {
      nextErrors.sourceUrl = 'نشانی منبع باید با http:// یا https:// شروع شود'
    }
    if (readingValue) {
      const minutes = Number(readingValue)
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
        nextErrors.readingTime = 'زمان مطالعه باید عددی بین ۱ تا ۱۲۰ دقیقه باشد'
      }
    }
    if (status === 'published' && !trimmedSummary) {
      nextErrors.summary = 'برای انتشار، خلاصه خبر را وارد کنید'
    }
    if (status === 'published' && !body.trim()) {
      nextErrors.body = 'برای انتشار، متن خبر را وارد کنید'
    }
    // همان قاعدهٔ سرور: تصویر بدون متن جانشین جایی در سایت ندارد.
    if (coverImageUrl.trim() && !imageAlt.trim()) {
      nextErrors.imageAlt = 'برای تصویر کاور، توضیح تصویر را بنویسید'
    }
    if (imageAlt.trim().length > 200) {
      nextErrors.imageAlt = 'توضیح تصویر حداکثر ۲۰۰ نویسه است'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const basePayload = buildNewsPayload({
      title, 
      slug, 
      categorySlug, 
      sourceSlug, 
      sourceUrl, 
      summary, 
      titleSv, 
      excerptSv, 
      bodySv, 
      body, 
      coverImageUrl, 
      imageAlt, 
      readingTime, 
      status, 
      publishedAt,
    })

    const payload =
      status === 'published' && sendPush
        ? { ...basePayload, sendPush: true, pushScope }
        : basePayload

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (item) {
      updateNews.mutate({ id: item.id, payload }, { onSuccess, onError })
    } else {
      createNews.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش خبر' : 'خبر جدید'}
      description="فقط فیلدهای ستاره‌دار لازم‌اند؛ بقیه را می‌توانید خالی بگذارید."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="news-form" className="btn btn--primary" disabled={pending}>
            {pending ? 'در حال ذخیره…' : 'ذخیره خبر'}
          </button>
        </>
      }
    >
      <form id="news-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={NEWS_FIELD_LABELS}
            shown={['title', 'slug', 'categorySlug', 'sourceSlug', 'readingTime', 'sourceUrl', 'summary', 'coverImageUrl', 'imageAlt', 'titleSv', 'excerptSv', 'bodySv', 'body', 'status', 'publishedAt']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <div className="form-grid--full">
          <FormField
            id="news-title"
            label="عنوان خبر"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              clearError('title')
            }}
            error={fieldErrors.title}
            maxLength={200}
            required
          />
        </div>

        <SelectField
          id="news-category"
          label="دسته‌بندی"
          value={categorySlug}
          onChange={(event) => {
            setCategorySlug(event.target.value)
            clearError('categorySlug')
          }}
          options={options.categories.map((category) => ({
            value: category.slug,
            label: category.label,
          }))}
          placeholder="انتخاب دسته"
          error={fieldErrors.categorySlug}
          required
        />

        <div className="form-grid--full">
          <TextareaField
            id="news-summary"
            label="خلاصه"
            value={summary}
            onChange={(event) => {
              setSummary(event.target.value)
              clearError('summary')
            }}
            error={fieldErrors.summary}
            rows={3}
            maxLength={500}
            hint="در کارت فهرست اخبار نمایش داده می‌شود؛ برای انتشار الزامی است."
          />
        </div>

        <div className="form-grid--full">
          <div className="news-cover">
            <span className="field__label">تصویر منتخب (اختیاری)</span>
            {safeMediaSrc(coverImageUrl) ? (
              <div className="news-cover__preview">
                <img
                  src={safeMediaSrc(coverImageUrl)!}
                  alt={imageAlt.trim() || 'پیش‌نمایش تصویر خبر'}
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : (
              <p className="news-cover__empty">
                بدون تصویر: هنگام اشتراک‌گذاری این خبر در شبکه‌های اجتماعی و در نتایج جست‌وجو تصویری نمایش داده نمی‌شود.
              </p>
            )}
            <div className="news-cover__actions">
              <input
                ref={coverInputRef}
                type="file"
                accept={COVER_ACCEPT.join(',')}
                hidden
                onChange={uploadCover}
              />
              <button
                type="button"
                className="btn btn--ghost"
                disabled={coverUploading}
                onClick={() => coverInputRef.current?.click()}
              >
                {coverUploading ? 'در حال آپلود…' : coverImageUrl ? 'تغییر تصویر' : 'انتخاب تصویر'}
              </button>
              {coverImageUrl && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    // alt به همان تصویر تعلق دارد؛ با حذف تصویر دور ریخته می‌شود.
                    setCoverImageUrl('')
                    setImageAlt('')
                    clearError('imageAlt')
                  }}
                >
                  حذف تصویر
                </button>
              )}
            </div>
            <p className="field__hint">
              PNG، JPEG یا WebP تا ۲ مگابایت و عرض حداقل ۱۲۰۰ پیکسل (نسبت ۱۶:۹ بهترین
              نتیجه را دارد). همین تصویر هنگام اشتراک‌گذاری خبر در شبکه‌های اجتماعی
              و در نتایج جست‌وجو نمایش داده می‌شود.
            </p>
            {(coverError || fieldErrors.coverImageUrl) && (
              <p className="news-cover__error">{coverError ?? fieldErrors.coverImageUrl}</p>
            )}
          </div>
        </div>

        <div className="form-grid--full">
          <TextareaField
            id="news-body"
            label="متن خبر"
            value={body}
            onChange={(event) => {
              setBody(event.target.value)
              clearError('body')
            }}
            error={fieldErrors.body}
            rows={14}
            maxLength={20000}
            hint="با یک خط خالی بین پاراگراف‌ها، متن در صفحه خبر پاراگراف‌بندی می‌شود."
          />
        </div>

        <SelectField
          id="news-status"
          label="وضعیت"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as NewsStatus)
            clearError('status')
            clearError('summary')
            clearError('body')
          }}
          options={STATUS_OPTIONS}
          error={fieldErrors.status}
          required
        />

        <div className="form-grid--full">
          <AdvancedSection defaultOpen={advancedOpen}>
            <FormField
              id="news-slug"
              label="نشانی صفحه (به انگلیسی)"
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value.toLowerCase())
                clearError('slug')
              }}
              error={fieldErrors.slug}
              dir="ltr"
              maxLength={120}
              placeholder="auto-generated"
              hint="اگر خالی بماند، از روی عنوان خودکار ساخته می‌شود؛ باید یکتا باشد."
            />

            <SelectField
              id="news-source"
              label="منبع"
              value={sourceSlug}
              onChange={(event) => {
                setSourceSlug(event.target.value)
                clearError('sourceSlug')
              }}
              options={options.sources.map((source) => ({ value: source.slug, label: source.label }))}
              placeholder="بدون منبع"
              error={fieldErrors.sourceSlug}
              hint="نام منبع در کارت و پایین خبر نمایش داده می‌شود."
            />

            <FormField
              id="news-reading-time"
              label="زمان مطالعه (دقیقه)"
              type="number"
              value={readingTime}
              onChange={(event) => {
                setReadingTime(event.target.value)
                clearError('readingTime')
              }}
              error={fieldErrors.readingTime}
              min={1}
              max={120}
              dir="ltr"
              hint="خالی بماند، نمایش داده نمی‌شود."
            />

            <div className="form-grid--full">
              <FormField
                id="news-source-url"
                label="نشانی خبر اصلی"
                value={sourceUrl}
                onChange={(event) => {
                  setSourceUrl(event.target.value)
                  clearError('sourceUrl')
                }}
                error={fieldErrors.sourceUrl}
                dir="ltr"
                maxLength={2048}
                placeholder="https://example.se/news"
              />
            </div>

            <div className="form-grid--full">
              <FormField
                id="news-image-alt"
                label="توضیح تصویر"
                value={imageAlt}
                onChange={(event) => {
                  setImageAlt(event.target.value)
                  clearError('imageAlt')
                }}
                error={fieldErrors.imageAlt}
                maxLength={200}
                required={Boolean(coverImageUrl.trim())}
                hint="تصویر را برای کسی توصیف کنید که آن را نمی‌بیند: «صف متقاضیان در ادارهٔ مهاجرت». نه تکرار عنوان و نه فهرست کلیدواژه. با داشتن تصویر، نوشتن این توضیح الزامی است و اگر تصویر حذف شود پاک می‌شود."
              />
            </div>

            <div className="form-grid--full">
              <FormField
                id="news-title-sv"
                label="عنوان سوئدی (اختیاری)"
                value={titleSv}
                onChange={(event) => {
                  setTitleSv(event.target.value)
                  clearError('titleSv')
                }}
                error={fieldErrors.titleSv}
                dir="ltr"
                maxLength={200}
                placeholder="Rubrik på svenska"
                hint="اختیاری. نسخهٔ سوئدی خبر فقط وقتی ساخته می‌شود که عنوان، خلاصه و متن سوئدی هر سه پر باشند."
              />
            </div>

            <div className="form-grid--full">
              <TextareaField
                id="news-excerpt-sv"
                label="خلاصهٔ سوئدی (اختیاری)"
                value={excerptSv}
                onChange={(event) => {
                  setExcerptSv(event.target.value)
                  clearError('excerptSv')
                }}
                error={fieldErrors.excerptSv}
                rows={3}
                maxLength={500}
                dir="ltr"
                hint="خلاصهٔ کوتاه نسخهٔ سوئدی؛ بدون آن هیچ نسخهٔ سوئدی ساخته نمی‌شود، حتی اگر عنوان و متن سوئدی پر باشند."
              />
            </div>

            <div className="form-grid--full">
              <TextareaField
                id="news-body-sv"
                label="متن خبر سوئدی (اختیاری)"
                value={bodySv}
                onChange={(event) => {
                  setBodySv(event.target.value)
                  clearError('bodySv')
                }}
                error={fieldErrors.bodySv}
                rows={14}
                maxLength={20000}
                dir="ltr"
                hint="ترجمهٔ کامل متن به سوئدی، با یک خط خالی بین پاراگراف‌ها. نسخهٔ سوئدی فقط با این متن ساخته می‌شود."
              />
            </div>

            {swedishIncomplete && (
              <div className="form-grid--full">
                <p className="field__hint">
                  نسخهٔ سوئدی نیمه‌کاره است: تا عنوان، خلاصه و متن سوئدی هر سه پر نشوند، خبر در
                  سایت فقط فارسی می‌ماند و نسخهٔ سوئدی ندارد.
                </p>
              </div>
            )}

            <FormField
              id="news-published-at"
              label="تاریخ انتشار"
              type="datetime-local"
              value={publishedAt}
              onChange={(event) => {
                setPublishedAt(event.target.value)
                clearError('publishedAt')
              }}
              error={fieldErrors.publishedAt}
              hint="خالی بماند و وضعیت «منتشرشده» باشد، همین لحظه ثبت می‌شود."
            />
          </AdvancedSection>
        </div>

        {status === 'published' && (
          <div className="form-grid--full news-push-box">
            <label className="news-push-box__check" htmlFor="news-send-push">
              <input
                id="news-send-push"
                type="checkbox"
                checked={sendPush}
                onChange={(event) => setSendPush(event.target.checked)}
              />
              <span>ارسال پوش نوتیفیکیشن هنگام انتشار خبر به موبایل و مرورگر</span>
            </label>
            {sendPush && (
              <SelectField
                id="news-push-scope"
                label="گسترهٔ ارسال پوش"
                value={pushScope}
                onChange={(event) => setPushScope(event.target.value as 'category' | 'urgent')}
                options={[
                  { value: 'category', label: 'فقط مشترکان این دسته و همه‌چیز' },
                  { value: 'urgent', label: 'خبر فوری (تمام مشترکان بخش اخبار)' },
                ]}
              />
            )}
          </div>
        )}

        <div className="form-grid--full">
          <p className="field__hint">
            فقط خبرهای «منتشرشده» با تاریخ گذشته در /news دیده می‌شوند؛ پیش‌نویس و آرشیو در سایت
            نمایش داده نمی‌شوند.
          </p>
        </div>
      </form>
    </Modal>
  )
}
