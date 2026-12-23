import './BusinessFormModal.css'
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { BUSINESS_FIELD_LABELS } from '@/lib/fieldLabels'
import FormField from '@/components/FormField/FormField'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateBusiness, useUpdateBusiness, useUploadBusinessLogo } from '@/hooks/useAdminBusinesses'
import { LOGO_ACCEPT, LogoImageError, inspectLogoImage } from '@/lib/businessLogo'
import { buildBusinessPayload } from '@/lib/domainPayloads'
import { ApiError } from '@/services/apiClient'
import type { AdminBusiness, AdminBusinessOptions, FieldErrors } from '@/types'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'
import { slugifyBusinessName } from '@/utils/slug'

interface BusinessFormModalProps {
  open: boolean
  business: AdminBusiness | null
  options: AdminBusinessOptions
  onClose: () => void
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^[+0-9()\-\s]{3,40}$/
const UPLOADED_LOGO_PATTERN = /^\/api\/media\/businesses\/[0-9a-f-]+\.(png|jpg|webp)$/i

/**
 * فرم فقط هنگام باز بودن سوار می‌شود؛ مقدار اولیه از کسب‌وکار (ویرایش) یا خالی
 * (مورد جدید) گرفته می‌شود و همگام‌سازی جداگانه لازم نیست.
 */
export default function BusinessFormModal({ open, ...rest }: BusinessFormModalProps) {
  if (!open) return null
  return <BusinessForm {...rest} />
}

function BusinessForm({
  business,
  options,
  onClose,
}: Omit<BusinessFormModalProps, 'open'>) {
  const createBusiness = useCreateBusiness()
  const updateBusiness = useUpdateBusiness()
  const uploadLogo = useUploadBusinessLogo()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(business?.name ?? '')
  const [slug, setSlug] = useState(business?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(business))
  const [categoryId, setCategoryId] = useState(business?.categoryId ?? options.categories[0]?.id ?? '')
  const [cityId, setCityId] = useState(business?.cityId ?? '')
  const [tagline, setTagline] = useState(business?.tagline ?? '')
  const [description, setDescription] = useState(business?.description ?? '')
  const [contactEmail, setContactEmail] = useState(business?.contactEmail ?? '')
  const [contactPhone, setContactPhone] = useState(business?.contactPhone ?? '')
  const [websiteUrl, setWebsiteUrl] = useState(business?.websiteUrl ?? '')
  const [logoUrl, setLogoUrl] = useState(business?.logoUrl ?? '')
  const [isPublished, setIsPublished] = useState(business?.isPublished ?? false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا کسب‌وکار
  // ویرایشی وب‌سایت یا نشانی لوگو دارد (نشانی صفحه همیشه پر است).
  const advancedOpen =
    ['slug', 'websiteUrl', 'logoUrl'].some((key) => Boolean(fieldErrors[key])) ||
    Boolean(business && (business.websiteUrl || business.logoUrl))
  const [logoError, setLogoError] = useState<string | null>(null)
  const [logoNotice, setLogoNotice] = useState<string | null>(null)

  const isEditing = Boolean(business)
  const pending = createBusiness.isPending || updateBusiness.isPending
  const busy = pending || uploadLogo.isPending
  const error = createBusiness.error ?? updateBusiness.error

  const clearError = (key: string) => {
    setFieldErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const handleNameChange = (value: string) => {
    setName(value)
    clearError('name')
    if (!slugTouched) {
      setSlug(slugifyBusinessName(value))
      clearError('slug')
    }
  }

  const handleLogoFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // مقدار ورودی پاک می‌شود تا انتخاب دوباره همان فایل هم رویداد بدهد.
    event.target.value = ''
    if (!file) return

    setLogoError(null)
    setLogoNotice(null)
    clearError('logoUrl')

    try {
      await inspectLogoImage(file)
    } catch (validationError) {
      setLogoError(
        validationError instanceof LogoImageError ? validationError.message : 'تصویر انتخابی معتبر نیست',
      )
      return
    }

    uploadLogo.mutate(file, {
      onSuccess: (uploaded) => {
        setLogoUrl(uploaded.url)
        setLogoNotice(`لوگو آپلود شد — ${uploaded.width}×${uploaded.height} پیکسل`)
      },
      onError: (uploadError) => {
        setLogoError(uploadError.message || 'آپلود لوگو ناموفق بود')
      },
    })
  }

  const clearLogo = () => {
    setLogoUrl('')
    setLogoError(null)
    setLogoNotice(null)
    clearError('logoUrl')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    const trimmedName = name.trim()
    const trimmedSlug = slug.trim()
    const trimmedTagline = tagline.trim()
    const trimmedEmail = contactEmail.trim()
    const trimmedPhone = contactPhone.trim()
    const trimmedWebsite = websiteUrl.trim()
    const trimmedLogo = logoUrl.trim()

    if (trimmedName.length < 2) nextErrors.name = 'نام کسب‌وکار باید حداقل ۲ نویسه باشد'
    if (!categoryId) nextErrors.categoryId = 'دسته کسب‌وکار را انتخاب کنید'
    if (trimmedSlug && (trimmedSlug.length > 120 || !SLUG_PATTERN.test(trimmedSlug))) {
      nextErrors.slug = 'نشانی فقط با حروف لاتین کوچک، عدد و خط تیره مجاز است'
    }
    if (trimmedTagline.length > 160) nextErrors.tagline = 'حداکثر ۱۶۰ نویسه مجاز است'
    if (description.length > 5000) nextErrors.description = 'حداکثر ۵۰۰۰ نویسه مجاز است'
    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) nextErrors.contactEmail = 'ایمیل معتبر نیست'
    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) nextErrors.contactPhone = 'شماره تلفن معتبر نیست'
    if (trimmedWebsite && !safeHttpUrl(trimmedWebsite)) {
      nextErrors.websiteUrl = 'نشانی باید با http:// یا https:// شروع شود'
    }
    if (trimmedLogo && !safeHttpUrl(trimmedLogo) && !UPLOADED_LOGO_PATTERN.test(trimmedLogo)) {
      nextErrors.logoUrl = 'نشانی لوگو باید با http:// یا https:// شروع شود یا فایل آپلودشده باشد'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload = buildBusinessPayload({
      name, 
      slug, 
      categoryId, 
      cityId, 
      tagline, 
      description, 
      contactEmail, 
      contactPhone, 
      websiteUrl, 
      logoUrl, 
      isPublished,
    })

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (business) {
      updateBusiness.mutate({ id: business.id, payload }, { onSuccess, onError })
    } else {
      createBusiness.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش کسب‌وکار' : 'کسب‌وکار جدید'}
      description="فقط فیلدهای ستاره‌دار لازم‌اند. پروفایل پس از انتشار بلافاصله در سایت دیده می‌شود."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="business-form" className="btn btn--primary" disabled={busy}>
            {pending ? 'در حال ذخیره…' : 'ذخیره کسب‌وکار'}
          </button>
        </>
      }
    >
      <form id="business-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={BUSINESS_FIELD_LABELS}
            shown={['name', 'slug', 'categoryId', 'cityId', 'tagline', 'description', 'contactEmail', 'contactPhone', 'websiteUrl', 'logoUrl']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <FormField
          id="business-name"
          label="نام کسب‌وکار"
          value={name}
          onChange={(event) => handleNameChange(event.target.value)}
          error={fieldErrors.name}
          maxLength={120}
          required
        />

        <SelectField
          id="business-category"
          label="دسته‌بندی"
          value={categoryId}
          onChange={(event) => {
            setCategoryId(event.target.value)
            clearError('categoryId')
          }}
          options={options.categories.map((category) => ({
            value: category.id,
            label: category.name,
          }))}
          placeholder="انتخاب دسته"
          error={fieldErrors.categoryId}
          required
        />

        <SelectField
          id="business-city"
          label="شهر"
          value={cityId}
          onChange={(event) => {
            setCityId(event.target.value)
            clearError('cityId')
          }}
          options={options.cities.map((city) => ({ value: city.id, label: city.name }))}
          placeholder="بدون شهر مشخص"
          error={fieldErrors.cityId}
        />

        <div className="form-grid--full">
          <FormField
            id="business-tagline"
            label="یک‌خطی معرفی"
            value={tagline}
            onChange={(event) => {
              setTagline(event.target.value)
              clearError('tagline')
            }}
            error={fieldErrors.tagline}
            maxLength={160}
            hint="در کارت فهرست و زیر عنوان پروفایل نمایش داده می‌شود."
          />
        </div>

        <div className="form-grid--full">
          <TextareaField
            id="business-description"
            label="متن معرفی"
            value={description}
            onChange={(event) => {
              setDescription(event.target.value)
              clearError('description')
            }}
            error={fieldErrors.description}
            rows={8}
            maxLength={5000}
            hint="با یک خط خالی بین پاراگراف‌ها، متن در صفحه عمومی پاراگراف‌بندی می‌شود."
          />
        </div>

        <FormField
          id="business-email"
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
        />

        <FormField
          id="business-phone"
          label="تلفن تماس"
          type="tel"
          value={contactPhone}
          onChange={(event) => {
            setContactPhone(event.target.value)
            clearError('contactPhone')
          }}
          error={fieldErrors.contactPhone}
          dir="ltr"
          maxLength={40}
          placeholder="+46 70 123 45 67"
        />

        <div className="form-grid--full">
          <AdvancedSection defaultOpen={advancedOpen}>
            <FormField
              id="business-slug"
              label="نشانی صفحه (به انگلیسی)"
              value={slug}
              onChange={(event) => {
                setSlugTouched(true)
                setSlug(event.target.value.toLowerCase())
                clearError('slug')
              }}
              error={fieldErrors.slug}
              dir="ltr"
              maxLength={120}
              placeholder="auto-generated-from-name"
              hint="از روی نام خودکار ساخته می‌شود و قابل ویرایش است؛ باید یکتا باشد. اگر خالی بماند، خودکار ساخته می‌شود."
            />

            <div className="form-grid--full">
              <FormField
                id="business-website"
                label="نشانی وب‌سایت"
                value={websiteUrl}
                onChange={(event) => {
                  setWebsiteUrl(event.target.value)
                  clearError('websiteUrl')
                }}
                error={fieldErrors.websiteUrl}
                dir="ltr"
                maxLength={2048}
                placeholder="https://business.se"
                hint="در پروفایل عمومی به‌صورت پیوند به وب‌سایت شما نمایش داده می‌شود."
              />
            </div>

            <div className="form-grid--full">
              <FormField
                id="business-logo"
                label="یا نشانی لوگو"
                value={logoUrl}
                onChange={(event) => {
                  setLogoUrl(event.target.value)
                  setLogoError(null)
                  setLogoNotice(null)
                  clearError('logoUrl')
                }}
                error={fieldErrors.logoUrl}
                dir="ltr"
                placeholder="https://cdn.example.se/logo.png"
                hint="آپلود فایل همین مقدار را پر می‌کند؛ نشانی بیرونی هم مجاز است."
              />
            </div>
          </AdvancedSection>
        </div>

        <div className="form-grid--full">
          <div className="business-logo-picker">
            <div className="business-logo-picker__preview">
              {safeMediaSrc(logoUrl) ? (
                <img src={safeMediaSrc(logoUrl)!} alt="پیش‌نمایش لوگو" referrerPolicy="no-referrer" />
              ) : (
                <span className="business-logo-picker__empty">لوگو</span>
              )}
            </div>

            <div className="business-logo-picker__body">
              <span className="field__label">لوگو</span>
              <p className="field__hint">
                PNG، JPEG یا WebP — حداکثر ۲ مگابایت و ۴۰۹۶ پیکسل در هر بُعد.
              </p>

              <input
                ref={fileInputRef}
                id="business-logo-file"
                className="sr-only"
                type="file"
                accept={LOGO_ACCEPT}
                onChange={handleLogoFile}
                disabled={busy}
              />

              <div className="business-logo-picker__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                >
                  {uploadLogo.isPending ? 'در حال آپلود…' : logoUrl.trim() ? 'جایگزینی فایل' : 'انتخاب فایل'}
                </button>
                {logoUrl.trim() && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={clearLogo} disabled={busy}>
                    حذف لوگو
                  </button>
                )}
              </div>

              {logoError && (
                <p className="field__error" role="alert">
                  {logoError}
                </p>
              )}
              {logoNotice && <p className="field__hint business-logo-picker__notice">{logoNotice}</p>}
            </div>
          </div>
        </div>

        <div className="field form-grid--full">
          <span className="field__label">وضعیت انتشار</span>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(event) => setIsPublished(event.target.checked)}
            />
            <span>در فهرست کسب‌وکارهای سایت نمایش داده شود</span>
          </label>
          <p className="field__hint">
            پیش‌نویس در سایت دیده نمی‌شود و پروفایل عمومی آن ۴۰۴ برمی‌گرداند.
          </p>
        </div>
      </form>
    </Modal>
  )
}
