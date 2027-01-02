import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { NEWS_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildNewsPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateNews, useUpdateNews } from '@/hooks/useAdminNews'
import { ApiError } from '@/services/apiClient'
import NewsCoverUploadSection from './NewsCoverUploadSection'
import NewsAdvancedFields from './NewsAdvancedFields'
import { NEWS_STATUS_OPTIONS, toLocalInput, validateNewsForm } from './newsFormValidation'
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
  const [titleSv, setTitleSv] = useState(item?.titleSv ?? '')
  const [excerptSv, setExcerptSv] = useState(item?.excerptSv ?? '')
  const [bodySv, setBodySv] = useState(item?.bodySv ?? '')
  const [body, setBody] = useState(item?.body ?? '')
  const [readingTime, setReadingTime] = useState(
    item?.readingTime === null || item?.readingTime === undefined ? '' : String(item.readingTime),
  )
  const [coverImageUrl, setCoverImageUrl] = useState(item?.coverImageUrl ?? '')
  const [imageAlt, setImageAlt] = useState(item?.imageAlt ?? '')
  const [status, setStatus] = useState<NewsStatus>(item?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(toLocalInput(item?.publishedAt ?? null))
  const [sendPush, setSendPush] = useState(false)
  const [pushScope, setPushScope] = useState<'category' | 'urgent'>('category')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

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

  const swedishParts = [titleSv, excerptSv, bodySv].map((value) => value.trim().length > 0)
  const swedishFilled = swedishParts.filter(Boolean).length
  const swedishIncomplete = swedishFilled > 0 && swedishFilled < swedishParts.length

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

    const nextErrors = validateNewsForm({
      title,
      slug,
      categorySlug,
      summary,
      titleSv,
      excerptSv,
      bodySv,
      body,
      sourceUrl,
      readingTime,
      coverImageUrl,
      imageAlt,
      status,
    })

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

        <NewsCoverUploadSection
          coverImageUrl={coverImageUrl}
          imageAlt={imageAlt}
          fieldError={fieldErrors.coverImageUrl}
          onChangeCover={(url) => {
            setCoverImageUrl(url)
            clearError('coverImageUrl')
          }}
          onRemoveCover={() => {
            setCoverImageUrl('')
            setImageAlt('')
            clearError('imageAlt')
          }}
        />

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
          options={NEWS_STATUS_OPTIONS}
          error={fieldErrors.status}
          required
        />

        <NewsAdvancedFields
          defaultOpen={advancedOpen}
          slug={slug}
          sourceSlug={sourceSlug}
          readingTime={readingTime}
          sourceUrl={sourceUrl}
          imageAlt={imageAlt}
          hasCoverImage={Boolean(coverImageUrl.trim())}
          titleSv={titleSv}
          excerptSv={excerptSv}
          bodySv={bodySv}
          publishedAt={publishedAt}
          swedishIncomplete={swedishIncomplete}
          sources={options.sources}
          fieldErrors={fieldErrors}
          onChange={{
            slug: (v) => { setSlug(v); clearError('slug') },
            sourceSlug: (v) => { setSourceSlug(v); clearError('sourceSlug') },
            readingTime: (v) => { setReadingTime(v); clearError('readingTime') },
            sourceUrl: (v) => { setSourceUrl(v); clearError('sourceUrl') },
            imageAlt: (v) => { setImageAlt(v); clearError('imageAlt') },
            titleSv: (v) => { setTitleSv(v); clearError('titleSv') },
            excerptSv: (v) => { setExcerptSv(v); clearError('excerptSv') },
            bodySv: (v) => { setBodySv(v); clearError('bodySv') },
            publishedAt: (v) => { setPublishedAt(v); clearError('publishedAt') },
          }}
        />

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
