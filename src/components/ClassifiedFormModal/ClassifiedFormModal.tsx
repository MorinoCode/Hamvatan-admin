import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { CLASSIFIED_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildClassifiedPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateClassified, useUpdateClassified } from '@/hooks/useAdminClassifieds'
import { ApiError } from '@/services/apiClient'
import type {
  AdminClassified,
  AdminClassifiedOptions,
  ClassifiedPriceType,
  ClassifiedStatus,
  FieldErrors,
} from '@/types'
import ClassifiedAdvancedFields from './ClassifiedAdvancedFields'
import {
  CLASSIFIED_PRICE_TYPE_OPTIONS,
  CLASSIFIED_STATUS_OPTIONS,
  toLocalInput,
  validateClassifiedForm,
} from './classifiedFormValidation'

interface ClassifiedFormModalProps {
  open: boolean
  item: AdminClassified | null
  options: AdminClassifiedOptions
  onClose: () => void
}

/**
 * فرم فقط هنگام باز بودن سوار می‌شود؛ مقدار اولیه از آگهی (ویرایش) یا خالی
 * (آگهی جدید) گرفته می‌شود و همگام‌سازی جداگانه لازم نیست.
 */
export default function ClassifiedFormModal({ open, ...rest }: ClassifiedFormModalProps) {
  if (!open) return null
  return <ClassifiedForm {...rest} />
}

function ClassifiedForm({ item, options, onClose }: Omit<ClassifiedFormModalProps, 'open'>) {
  const createClassified = useCreateClassified()
  const updateClassified = useUpdateClassified()

  const [title, setTitle] = useState(item?.title ?? '')
  const [slug, setSlug] = useState(item?.slug ?? '')
  const [categorySlug, setCategorySlug] = useState(
    item?.categorySlug ?? options.categories[0]?.slug ?? '',
  )
  const [citySlug, setCitySlug] = useState(item?.citySlug ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [priceType, setPriceType] = useState<ClassifiedPriceType>(item?.priceType ?? 'negotiable')
  const [priceAmount, setPriceAmount] = useState(
    item?.priceAmount === null || item?.priceAmount === undefined ? '' : String(item.priceAmount),
  )
  const [currency, setCurrency] = useState(item?.currency ?? 'SEK')
  const [contactName, setContactName] = useState(item?.contactName ?? '')
  const [contactEmail, setContactEmail] = useState(item?.contactEmail ?? '')
  const [contactPhone, setContactPhone] = useState(item?.contactPhone ?? '')
  const [status, setStatus] = useState<ClassifiedStatus>(item?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(toLocalInput(item?.publishedAt ?? null))
  const [expiresAt, setExpiresAt] = useState(toLocalInput(item?.expiresAt ?? null))
  const [sendPush, setSendPush] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا آگهی ویرایشی
  // تاریخ انقضا دارد (نشانی و تاریخ انتشار همیشه پر هستند).
  const advancedOpen =
    ['slug', 'publishedAt', 'expiresAt'].some((key) => Boolean(fieldErrors[key])) ||
    Boolean(item?.expiresAt)

  const isEditing = Boolean(item)
  const pending = createClassified.isPending || updateClassified.isPending
  const error = createClassified.error ?? updateClassified.error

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

    const nextErrors = validateClassifiedForm({
      title,
      slug,
      categorySlug,
      description,
      priceType,
      priceAmount,
      currency,
      contactEmail,
      contactPhone,
      status,
      publishedAt,
      expiresAt,
    })

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const basePayload = buildClassifiedPayload({
      title, 
      slug, 
      categorySlug, 
      citySlug, 
      description, 
      priceType, 
      priceAmount, 
      currency, 
      contactName, 
      contactEmail, 
      contactPhone, 
      status, 
      publishedAt, 
      expiresAt,
    })

    const payload =
      status === 'active' && sendPush ? { ...basePayload, sendPush: true } : basePayload

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (item) {
      updateClassified.mutate({ id: item.id, payload }, { onSuccess, onError })
    } else {
      createClassified.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش آگهی متفرقه' : 'آگهی متفرقه جدید'}
      description="فقط فیلدهای ستاره‌دار لازم‌اند؛ بقیه را می‌توانید خالی بگذارید."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="classified-form" className="btn btn--primary" disabled={pending}>
            {pending ? 'در حال ذخیره…' : 'ذخیره آگهی'}
          </button>
        </>
      }
    >
      <form id="classified-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={CLASSIFIED_FIELD_LABELS}
            shown={['title', 'slug', 'categorySlug', 'citySlug', 'description', 'priceType', 'priceAmount', 'currency', 'contactName', 'contactEmail', 'contactPhone', 'status', 'publishedAt', 'expiresAt']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <div className="form-grid--full">
          <FormField
            id="classified-title"
            label="عنوان آگهی"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              clearError('title')
            }}
            error={fieldErrors.title}
            maxLength={120}
            required
          />
        </div>

        <SelectField
          id="classified-category"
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

        <SelectField
          id="classified-city"
          label="شهر"
          value={citySlug}
          onChange={(event) => {
            setCitySlug(event.target.value)
            clearError('citySlug')
          }}
          options={options.cities.map((city) => ({ value: city.slug, label: city.label }))}
          placeholder="بدون شهر"
          error={fieldErrors.citySlug}
        />

        <div className="form-grid--full">
          <TextareaField
            id="classified-description"
            label="توضیحات آگهی"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value)
              clearError('description')
            }}
            error={fieldErrors.description}
            rows={10}
            maxLength={20000}
            hint="با یک خط خالی بین پاراگراف‌ها، متن در صفحه آگهی پاراگراف‌بندی می‌شود."
            required
          />
        </div>

        <SelectField
          id="classified-price-type"
          label="نوع قیمت"
          value={priceType}
          onChange={(event) => {
            setPriceType(event.target.value as ClassifiedPriceType)
            clearError('priceType')
            clearError('priceAmount')
          }}
          options={CLASSIFIED_PRICE_TYPE_OPTIONS}
          error={fieldErrors.priceType}
          required
        />

        <FormField
          id="classified-price-amount"
          label="مبلغ"
          type="number"
          value={priceAmount}
          onChange={(event) => {
            setPriceAmount(event.target.value)
            clearError('priceAmount')
          }}
          error={fieldErrors.priceAmount}
          min={0}
          dir="ltr"
          hint="برای «توافقی» و «رایگان» خالی بماند."
        />

        <FormField
          id="classified-currency"
          label="ارز"
          value={currency}
          onChange={(event) => {
            setCurrency(event.target.value.toUpperCase())
            clearError('currency')
          }}
          error={fieldErrors.currency}
          dir="ltr"
          maxLength={3}
          hint="مثل SEK."
        />

        <FormField
          id="classified-contact-name"
          label="نام تماس"
          value={contactName}
          onChange={(event) => {
            setContactName(event.target.value)
            clearError('contactName')
          }}
          error={fieldErrors.contactName}
          maxLength={120}
        />

        <FormField
          id="classified-contact-email"
          label="ایمیل تماس"
          type="email"
          value={contactEmail}
          onChange={(event) => {
            setContactEmail(event.target.value)
            clearError('contactEmail')
          }}
          error={fieldErrors.contactEmail}
          dir="ltr"
          maxLength={254}
          placeholder="ads@example.se"
        />

        <FormField
          id="classified-contact-phone"
          label="شماره تماس"
          value={contactPhone}
          onChange={(event) => {
            setContactPhone(event.target.value)
            clearError('contactPhone')
            clearError('contactEmail')
          }}
          error={fieldErrors.contactPhone}
          dir="ltr"
          maxLength={40}
          placeholder="+46 70 000 00 00"
        />

        <SelectField
          id="classified-status"
          label="وضعیت"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ClassifiedStatus)
            clearError('status')
            clearError('contactEmail')
          }}
          options={CLASSIFIED_STATUS_OPTIONS}
          error={fieldErrors.status}
          required
        />

        {status === 'active' && (
          <div className="form-grid--full">
            <label className="checkbox-field" htmlFor="classified-send-push">
              <input
                id="classified-send-push"
                type="checkbox"
                checked={sendPush}
                onChange={(event) => setSendPush(event.target.checked)}
              />
              <span>ارسال پوش نوتیفیکیشن برای مشترکان این دستهٔ نیازمندی</span>
            </label>
          </div>
        )}

        <ClassifiedAdvancedFields
          defaultOpen={advancedOpen}
          slug={slug}
          publishedAt={publishedAt}
          expiresAt={expiresAt}
          fieldErrors={fieldErrors}
          onSlugChange={(value) => {
            setSlug(value)
            clearError('slug')
          }}
          onPublishedAtChange={(value) => {
            setPublishedAt(value)
            clearError('publishedAt')
          }}
          onExpiresAtChange={(value) => {
            setExpiresAt(value)
            clearError('expiresAt')
          }}
        />

        <div className="form-grid--full">
          <p className="field__hint">
            فقط آگهی‌های «منتشرشده» با تاریخ انتشار گذشته و انقضای نرسیده در سایت دیده
            می‌شوند؛ بقیه وضعیت‌ها در سایت نمایش داده نمی‌شوند.
          </p>
        </div>
      </form>
    </Modal>
  )
}
