import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { CLASSIFIED_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildClassifiedPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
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

interface ClassifiedFormModalProps {
  open: boolean
  item: AdminClassified | null
  options: AdminClassifiedOptions
  onClose: () => void
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const STATUS_OPTIONS: Array<{ value: ClassifiedStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

const PRICE_TYPE_OPTIONS: Array<{ value: ClassifiedPriceType; label: string }> = [
  { value: 'fixed', label: 'قیمت ثابت' },
  { value: 'negotiable', label: 'توافقی' },
  { value: 'free', label: 'رایگان' },
  { value: 'per_month', label: 'ماهانه' },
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

    const nextErrors: FieldErrors = {}
    const trimmedTitle = title.trim()
    const trimmedSlug = slug.trim().toLowerCase()
    const trimmedDescription = description.trim()
    const trimmedCurrency = currency.trim().toUpperCase()
    const trimmedEmail = contactEmail.trim()
    const trimmedPhone = contactPhone.trim()

    if (trimmedTitle.length < 3) nextErrors.title = 'عنوان باید حداقل ۳ نویسه باشد'
    if (trimmedTitle.length > 120) nextErrors.title = 'عنوان حداکثر ۱۲۰ نویسه است'
    if (!categorySlug) nextErrors.categorySlug = 'دسته آگهی را انتخاب کنید'
    if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
      nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
    }
    if (trimmedDescription.length < 10) nextErrors.description = 'توضیحات باید حداقل ۱۰ نویسه باشد'
    if (trimmedDescription.length > 20000) nextErrors.description = 'توضیحات حداکثر ۲۰۰۰۰ نویسه است'
    if (!/^[A-Z]{3}$/.test(trimmedCurrency)) nextErrors.currency = 'کد ارز باید سه حرف باشد'

    const amountValue = priceAmount.trim() === '' ? null : Number(priceAmount)
    if (amountValue !== null && (!Number.isFinite(amountValue) || amountValue < 0)) {
      nextErrors.priceAmount = 'مبلغ باید عددی نامنفی باشد'
    }
    if ((priceType === 'fixed' || priceType === 'per_month') && amountValue === null) {
      nextErrors.priceAmount = 'برای این نوع قیمت، مبلغ را وارد کنید'
    }

    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.contactEmail = 'ایمیل معتبر نیست'
    }
    if (status !== 'draft' && !trimmedEmail && !trimmedPhone) {
      nextErrors.contactEmail = 'برای انتشار، ایمیل یا شماره تماس را وارد کنید'
    }
    if (publishedAt && expiresAt && new Date(expiresAt) <= new Date(publishedAt)) {
      nextErrors.expiresAt = 'تاریخ انقضا باید بعد از تاریخ انتشار باشد'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload = buildClassifiedPayload({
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
          options={PRICE_TYPE_OPTIONS}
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
          options={STATUS_OPTIONS}
          error={fieldErrors.status}
          required
        />

        <div className="form-grid--full">
          <AdvancedSection defaultOpen={advancedOpen}>
            <FormField
              id="classified-slug"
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

            <FormField
              id="classified-published-at"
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

            <FormField
              id="classified-expires-at"
              label="تاریخ انقضا"
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => {
                setExpiresAt(event.target.value)
                clearError('expiresAt')
              }}
              error={fieldErrors.expiresAt}
              hint="خالی بماند، آگهی بدون انقضا می‌ماند."
            />
          </AdvancedSection>
        </div>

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
