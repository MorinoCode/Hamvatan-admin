import './BusinessFormModal.css'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { BUSINESS_FIELD_LABELS } from '@/lib/fieldLabels'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useCreateBusiness, useUpdateBusiness, useUploadBusinessLogo } from '@/hooks/useAdminBusinesses'
import { LogoImageError, inspectLogoImage } from '@/lib/businessLogo'
import { buildBusinessPayload } from '@/lib/domainPayloads'
import { ApiError } from '@/services/apiClient'
import type { AdminBusiness, AdminBusinessOptions, FieldErrors } from '@/types'
import { slugifyBusinessName } from '@/utils/slug'
import BusinessAdvancedFields from './BusinessAdvancedFields'
import BusinessLogoPicker from './BusinessLogoPicker'
import { validateBusinessForm } from './businessFormValidation'

interface BusinessFormModalProps {
  open: boolean
  business: AdminBusiness | null
  options: AdminBusinessOptions
  onClose: () => void
}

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
  const [address, setAddress] = useState(business?.address ?? '')
  const [mapsUrl, setMapsUrl] = useState(business?.mapsUrl ?? '')
  const [openingHours, setOpeningHours] = useState(business?.openingHours ?? '')
  const [instagramUrl, setInstagramUrl] = useState(business?.instagramUrl ?? '')
  const [telegramUrl, setTelegramUrl] = useState(business?.telegramUrl ?? '')
  const [isPublished, setIsPublished] = useState(business?.isPublished ?? false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا کسب‌وکار
  // ویرایشی فیلد تکمیلی (وب‌سایت، لوگو، آدرس، نقشه، ساعات کاری یا شبکه‌های اجتماعی) دارد.
  const advancedOpen =
    ['slug', 'websiteUrl', 'logoUrl', 'address', 'openingHours', 'mapsUrl', 'instagramUrl', 'telegramUrl'].some(
      (key) => Boolean(fieldErrors[key]),
    ) ||
    Boolean(
      business &&
        (business.websiteUrl ||
          business.logoUrl ||
          business.address ||
          business.openingHours ||
          business.mapsUrl ||
          business.instagramUrl ||
          business.telegramUrl),
    )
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

    const nextErrors = validateBusinessForm({
      name,
      slug,
      categoryId,
      tagline,
      description,
      contactEmail,
      contactPhone,
      websiteUrl,
      logoUrl,
    })

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const basePayload = buildBusinessPayload({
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

    const hasExtraFields = Boolean(
      address.trim() ||
        mapsUrl.trim() ||
        openingHours.trim() ||
        instagramUrl.trim() ||
        telegramUrl.trim() ||
        business?.address ||
        business?.mapsUrl ||
        business?.openingHours ||
        business?.instagramUrl ||
        business?.telegramUrl,
    )
    const payload = hasExtraFields
      ? {
          ...basePayload,
          address: address.trim() || null,
          mapsUrl: mapsUrl.trim() || null,
          openingHours: openingHours.trim() || null,
          instagramUrl: instagramUrl.trim() || null,
          telegramUrl: telegramUrl.trim() || null,
        }
      : basePayload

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
            shown={[
              'name',
              'slug',
              'categoryId',
              'cityId',
              'tagline',
              'description',
              'contactEmail',
              'contactPhone',
              'websiteUrl',
              'logoUrl',
              'address',
              'openingHours',
              'mapsUrl',
              'instagramUrl',
              'telegramUrl',
            ]}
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

        <BusinessAdvancedFields
          defaultOpen={advancedOpen}
          slug={slug}
          websiteUrl={websiteUrl}
          logoUrl={logoUrl}
          address={address}
          openingHours={openingHours}
          mapsUrl={mapsUrl}
          instagramUrl={instagramUrl}
          telegramUrl={telegramUrl}
          fieldErrors={fieldErrors}
          onSlugChange={(value) => {
            setSlugTouched(true)
            setSlug(value)
            clearError('slug')
          }}
          onWebsiteChange={(value) => {
            setWebsiteUrl(value)
            clearError('websiteUrl')
          }}
          onLogoUrlChange={(value) => {
            setLogoUrl(value)
            setLogoError(null)
            setLogoNotice(null)
            clearError('logoUrl')
          }}
          onAddressChange={(value) => {
            setAddress(value)
            clearError('address')
          }}
          onOpeningHoursChange={(value) => {
            setOpeningHours(value)
            clearError('openingHours')
          }}
          onMapsUrlChange={(value) => {
            setMapsUrl(value)
            clearError('mapsUrl')
          }}
          onInstagramUrlChange={(value) => {
            setInstagramUrl(value)
            clearError('instagramUrl')
          }}
          onTelegramUrlChange={(value) => {
            setTelegramUrl(value)
            clearError('telegramUrl')
          }}
        />

        <BusinessLogoPicker
          logoUrl={logoUrl}
          busy={busy}
          uploading={uploadLogo.isPending}
          error={logoError}
          notice={logoNotice}
          onSelectFile={handleLogoFile}
          onClear={clearLogo}
        />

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
