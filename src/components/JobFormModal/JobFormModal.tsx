import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { JOB_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildJobPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateJob, useUpdateJob } from '@/hooks/useAdminJobs'
import { ApiError } from '@/services/apiClient'
import type {
  AdminJob,
  AdminJobOptions,
  FieldErrors,
  JobEmploymentType,
  JobSalaryPeriod,
  JobStatus,
} from '@/types'

interface JobFormModalProps {
  open: boolean
  item: AdminJob | null
  options: AdminJobOptions
  onClose: () => void
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const URL_PATTERN = /^https?:\/\/[^\s]+$/i
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const STATUS_OPTIONS: Array<{ value: JobStatus; label: string }> = [
  { value: 'draft', label: 'پیش‌نویس' },
  { value: 'pending_review', label: 'در انتظار بازبینی' },
  { value: 'active', label: 'منتشرشده' },
  { value: 'paused', label: 'متوقف' },
  { value: 'expired', label: 'منقضی' },
  { value: 'rejected', label: 'ردشده' },
]

const TYPE_OPTIONS: Array<{ value: JobEmploymentType; label: string }> = [
  { value: 'full-time', label: 'تمام‌وقت' },
  { value: 'part-time', label: 'پاره‌وقت' },
  { value: 'remote', label: 'دورکاری' },
  { value: 'internship', label: 'کارآموزی' },
  { value: 'temporary', label: 'موقت' },
]

const PERIOD_OPTIONS: Array<{ value: JobSalaryPeriod; label: string }> = [
  { value: 'hour', label: 'در ساعت' },
  { value: 'month', label: 'در ماه' },
  { value: 'year', label: 'در سال' },
  { value: 'total', label: 'کل مبلغ' },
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
export default function JobFormModal({ open, ...rest }: JobFormModalProps) {
  if (!open) return null
  return <JobForm {...rest} />
}

function JobForm({ item, options, onClose }: Omit<JobFormModalProps, 'open'>) {
  const createJob = useCreateJob()
  const updateJob = useUpdateJob()

  const [title, setTitle] = useState(item?.title ?? '')
  const [slug, setSlug] = useState(item?.slug ?? '')
  const [categorySlug, setCategorySlug] = useState(
    item?.categorySlug ?? options.categories[0]?.slug ?? '',
  )
  const [citySlug, setCitySlug] = useState(item?.citySlug ?? '')
  const [employmentType, setEmploymentType] = useState<JobEmploymentType>(
    item?.employmentType ?? 'full-time',
  )
  const [companyName, setCompanyName] = useState(item?.companyName ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [isRemote, setIsRemote] = useState(item?.isRemote ?? false)
  const [salaryMin, setSalaryMin] = useState(
    item?.salaryMin === null || item?.salaryMin === undefined ? '' : String(item.salaryMin),
  )
  const [salaryMax, setSalaryMax] = useState(
    item?.salaryMax === null || item?.salaryMax === undefined ? '' : String(item.salaryMax),
  )
  const [salaryCurrency, setSalaryCurrency] = useState(item?.salaryCurrency ?? 'SEK')
  const [salaryPeriod, setSalaryPeriod] = useState<JobSalaryPeriod | ''>(item?.salaryPeriod ?? '')
  const [contactEmail, setContactEmail] = useState(item?.contactEmail ?? '')
  const [applyUrl, setApplyUrl] = useState(item?.applyUrl ?? '')
  const [status, setStatus] = useState<JobStatus>(item?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(toLocalInput(item?.publishedAt ?? null))
  const [expiresAt, setExpiresAt] = useState(toLocalInput(item?.expiresAt ?? null))
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا آگهی ویرایشی
  // تاریخ انقضا یا ارز غیرپیش‌فرض دارد (نشانی و تاریخ انتشار همیشه پر هستند).
  const advancedOpen =
    ['slug', 'salaryCurrency', 'publishedAt', 'expiresAt'].some((key) => Boolean(fieldErrors[key])) ||
    Boolean(item && (item.expiresAt || (item.salaryCurrency && item.salaryCurrency !== 'SEK')))

  const isEditing = Boolean(item)
  const pending = createJob.isPending || updateJob.isPending
  const error = createJob.error ?? updateJob.error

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
    const trimmedCompany = companyName.trim()
    const trimmedDescription = description.trim()
    const trimmedEmail = contactEmail.trim()
    const trimmedApplyUrl = applyUrl.trim()
    const trimmedCurrency = salaryCurrency.trim().toUpperCase()

    if (trimmedTitle.length < 3) nextErrors.title = 'عنوان باید حداقل ۳ نویسه باشد'
    if (trimmedTitle.length > 120) nextErrors.title = 'عنوان حداکثر ۱۲۰ نویسه است'
    if (!categorySlug) nextErrors.categorySlug = 'دسته شغلی را انتخاب کنید'
    if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
      nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
    }
    if (trimmedCompany.length < 2) nextErrors.companyName = 'نام کارفرما را وارد کنید'
    if (trimmedDescription.length < 10) nextErrors.description = 'توضیحات باید حداقل ۱۰ نویسه باشد'
    if (trimmedDescription.length > 20000) nextErrors.description = 'توضیحات حداکثر ۲۰۰۰۰ نویسه است'
    if (!/^[A-Z]{3}$/.test(trimmedCurrency)) nextErrors.salaryCurrency = 'کد ارز باید سه حرف باشد'

    const minValue = salaryMin.trim() === '' ? null : Number(salaryMin)
    const maxValue = salaryMax.trim() === '' ? null : Number(salaryMax)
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
    if (status !== 'draft' && !trimmedEmail && !trimmedApplyUrl) {
      nextErrors.contactEmail = 'برای انتشار، ایمیل تماس یا نشانی درخواست را وارد کنید'
    }
    if (publishedAt && expiresAt && new Date(expiresAt) <= new Date(publishedAt)) {
      nextErrors.expiresAt = 'تاریخ انقضا باید بعد از تاریخ انتشار باشد'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload = buildJobPayload({
      title, 
      slug, 
      categorySlug, 
      citySlug, 
      employmentType, 
      companyName, 
      description, 
      isRemote, 
      salaryMin, 
      salaryMax, 
      salaryCurrency, 
      salaryPeriod, 
      contactEmail, 
      applyUrl, 
      status, 
      publishedAt, 
      expiresAt,
    })

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (item) {
      updateJob.mutate({ id: item.id, payload }, { onSuccess, onError })
    } else {
      createJob.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش آگهی کاری' : 'آگهی کاری جدید'}
      description="فقط فیلدهای ستاره‌دار لازم‌اند؛ بقیه را می‌توانید خالی بگذارید."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="job-form" className="btn btn--primary" disabled={pending}>
            {pending ? 'در حال ذخیره…' : 'ذخیره آگهی'}
          </button>
        </>
      }
    >
      <form id="job-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={JOB_FIELD_LABELS}
            shown={['title', 'slug', 'categorySlug', 'citySlug', 'employmentType', 'companyName', 'description', 'salaryMin', 'salaryMax', 'salaryPeriod', 'salaryCurrency', 'contactEmail', 'applyUrl', 'status', 'publishedAt', 'expiresAt']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <div className="form-grid--full">
          <FormField
            id="job-title"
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
          id="job-category"
          label="دسته شغلی"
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
          id="job-city"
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

        <SelectField
          id="job-employment-type"
          label="نوع همکاری"
          value={employmentType}
          onChange={(event) => {
            setEmploymentType(event.target.value as JobEmploymentType)
            clearError('employmentType')
          }}
          options={TYPE_OPTIONS}
          error={fieldErrors.employmentType}
          required
        />

        <FormField
          id="job-company"
          label="نام کارفرما"
          value={companyName}
          onChange={(event) => {
            setCompanyName(event.target.value)
            clearError('companyName')
          }}
          error={fieldErrors.companyName}
          maxLength={120}
          required
        />

        <div className="form-grid--full">
          <TextareaField
            id="job-description"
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

        <FormField
          id="job-salary-min"
          label="حداقل حقوق"
          type="number"
          value={salaryMin}
          onChange={(event) => {
            setSalaryMin(event.target.value)
            clearError('salaryMin')
          }}
          error={fieldErrors.salaryMin}
          min={0}
          dir="ltr"
          hint="خالی بماند، «توافقی» نمایش داده می‌شود."
        />

        <FormField
          id="job-salary-max"
          label="حداکثر حقوق"
          type="number"
          value={salaryMax}
          onChange={(event) => {
            setSalaryMax(event.target.value)
            clearError('salaryMax')
          }}
          error={fieldErrors.salaryMax}
          min={0}
          dir="ltr"
        />

        <SelectField
          id="job-salary-period"
          label="دوره پرداخت"
          value={salaryPeriod}
          onChange={(event) => {
            setSalaryPeriod(event.target.value as JobSalaryPeriod | '')
            clearError('salaryPeriod')
          }}
          options={PERIOD_OPTIONS}
          placeholder="بدون دوره"
          error={fieldErrors.salaryPeriod}
        />

        <div className="form-grid--full">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={isRemote}
              onChange={(event) => {
                setIsRemote(event.target.checked)
                clearError('isRemote')
              }}
            />
            <span>این آگهی امکان دورکاری دارد</span>
          </label>
        </div>

        <FormField
          id="job-contact-email"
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
          placeholder="jobs@example.se"
        />

        <FormField
          id="job-apply-url"
          label="نشانی درخواست"
          value={applyUrl}
          onChange={(event) => {
            setApplyUrl(event.target.value)
            clearError('applyUrl')
          }}
          error={fieldErrors.applyUrl}
          dir="ltr"
          maxLength={2048}
          placeholder="https://example.se/apply"
        />

        <SelectField
          id="job-status"
          label="وضعیت"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as JobStatus)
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
              id="job-slug"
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
              id="job-salary-currency"
              label="ارز"
              value={salaryCurrency}
              onChange={(event) => {
                setSalaryCurrency(event.target.value.toUpperCase())
                clearError('salaryCurrency')
              }}
              error={fieldErrors.salaryCurrency}
              dir="ltr"
              maxLength={3}
              hint="مثل SEK."
            />

            <FormField
              id="job-published-at"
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
              id="job-expires-at"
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
            فقط آگهی‌های «منتشرشده» با تاریخ انتشار گذشته و انقضای نرسیده در سایت دیده می‌شوند؛
            بقیه وضعیت‌ها در سایت نمایش داده نمی‌شوند.
          </p>
        </div>
      </form>
    </Modal>
  )
}
