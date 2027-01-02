import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { JOB_FIELD_LABELS } from '@/lib/fieldLabels'
import { buildJobPayload } from '@/lib/domainPayloads'
import FormField from '@/components/FormField/FormField'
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
import JobAdvancedFields from './JobAdvancedFields'
import {
  JOB_PERIOD_OPTIONS,
  JOB_STATUS_OPTIONS,
  JOB_TYPE_OPTIONS,
  toLocalInput,
  validateJobForm,
} from './jobFormValidation'

interface JobFormModalProps {
  open: boolean
  item: AdminJob | null
  options: AdminJobOptions
  onClose: () => void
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
  const [contactPhone, setContactPhone] = useState(item?.contactPhone ?? '')
  const [applyUrl, setApplyUrl] = useState(item?.applyUrl ?? '')
  const [status, setStatus] = useState<JobStatus>(item?.status ?? 'draft')
  const [publishedAt, setPublishedAt] = useState(toLocalInput(item?.publishedAt ?? null))
  const [expiresAt, setExpiresAt] = useState(toLocalInput(item?.expiresAt ?? null))
  const [sendPush, setSendPush] = useState(false)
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

    const nextErrors = validateJobForm({
      title,
      slug,
      categorySlug,
      companyName,
      description,
      salaryMin,
      salaryMax,
      salaryCurrency,
      contactEmail,
      contactPhone,
      applyUrl,
      status,
      publishedAt,
      expiresAt,
    })

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const basePayload = buildJobPayload({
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
      contactPhone,
      applyUrl, 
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
            shown={['title', 'slug', 'categorySlug', 'citySlug', 'employmentType', 'companyName', 'description', 'salaryMin', 'salaryMax', 'salaryPeriod', 'salaryCurrency', 'contactEmail', 'contactPhone', 'applyUrl', 'status', 'publishedAt', 'expiresAt']}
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
          options={JOB_TYPE_OPTIONS}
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
          options={JOB_PERIOD_OPTIONS}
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
          id="job-contact-phone"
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
          options={JOB_STATUS_OPTIONS}
          error={fieldErrors.status}
          required
        />

        {status === 'active' && (
          <div className="form-grid--full">
            <label className="checkbox-field" htmlFor="job-send-push">
              <input
                id="job-send-push"
                type="checkbox"
                checked={sendPush}
                onChange={(event) => setSendPush(event.target.checked)}
              />
              <span>ارسال پوش نوتیفیکیشن برای مشترکان این دستهٔ کاری</span>
            </label>
          </div>
        )}

        <JobAdvancedFields
          defaultOpen={advancedOpen}
          slug={slug}
          salaryCurrency={salaryCurrency}
          publishedAt={publishedAt}
          expiresAt={expiresAt}
          fieldErrors={fieldErrors}
          onSlugChange={(value) => {
            setSlug(value)
            clearError('slug')
          }}
          onSalaryCurrencyChange={(value) => {
            setSalaryCurrency(value)
            clearError('salaryCurrency')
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
            فقط آگهی‌های «منتشرشده» با تاریخ انتشار گذشته و انقضای نرسیده در سایت دیده می‌شوند؛
            بقیه وضعیت‌ها در سایت نمایش داده نمی‌شوند.
          </p>
        </div>
      </form>
    </Modal>
  )
}
