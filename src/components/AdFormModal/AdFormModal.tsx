import './AdFormModal.css'
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { AD_FIELD_LABELS } from '@/lib/fieldLabels'
import FormField from '@/components/FormField/FormField'
import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import {
  AD_TYPE,
  AD_TYPE_LABELS,
  AD_TYPES,
  placementAccepts,
  placementPagesLabel,
} from '@/constants/ads'
import { useCreateAd, useUpdateAd, useUploadAdImage } from '@/hooks/useAdminAds'
import { useAdAvailability } from '@/hooks/useAdOps'
import { AD_IMAGE_ACCEPT, AdImageError, inspectAdImage } from '@/lib/creativeImage'
import { ApiError } from '@/services/apiClient'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'
import type {
  AdminAd,
  AdminAdPayload,
  AdminAdvertiser,
  AdminCampaign,
  AdminPlacement,
  AdType,
  FieldErrors,
} from '@/types'

interface AdFormModalProps {
  open: boolean
  ad: AdminAd | null
  advertisers: AdminAdvertiser[]
  campaigns: AdminCampaign[]
  placements: AdminPlacement[]
  onClose: () => void
}

/**
 * فرم فقط هنگام باز بودن سوار می‌شود؛ مقدار اولیه از آگهی (ویرایش) یا خالی
 * (آگهی جدید) گرفته می‌شود و اثری برای همگام‌سازی لازم نیست.
 */
export default function AdFormModal({ open, ...rest }: AdFormModalProps) {
  if (!open) return null
  return <AdForm {...rest} />
}

function AdForm({ ad, advertisers, campaigns, placements, onClose }: Omit<AdFormModalProps, 'open'>) {
  const createAd = useCreateAd()
  const updateAd = useUpdateAd()
  const uploadImage = useUploadAdImage()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [advertiserId, setAdvertiserId] = useState(ad?.advertiser.id ?? advertisers[0]?.id ?? '')
  const [campaignId, setCampaignId] = useState(ad?.campaign.id ?? '')
  const [type, setType] = useState<AdType>(ad?.type ?? AD_TYPE.BANNER)
  const [title, setTitle] = useState(ad?.title ?? '')
  const [description, setDescription] = useState(ad?.description ?? '')
  const [sponsor, setSponsor] = useState(ad?.sponsor ?? '')
  const [targetUrl, setTargetUrl] = useState(ad?.targetUrl ?? '')
  const [ctaLabel, setCtaLabel] = useState(ad?.ctaLabel ?? '')
  const [imageUrl, setImageUrl] = useState(ad?.imageUrl ?? '')
  const [imageWidth, setImageWidth] = useState(ad?.imageWidth ? String(ad.imageWidth) : '')
  const [imageHeight, setImageHeight] = useState(ad?.imageHeight ? String(ad.imageHeight) : '')
  const [priority, setPriority] = useState(String(ad?.priority ?? 0))
  const [isActive, setIsActive] = useState(ad?.isActive ?? true)
  const [placementCodes, setPlacementCodes] = useState<string[]>(ad?.placements ?? [])
  const [queue, setQueue] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // بخش «تنظیمات بیشتر» وقتی باز می‌شود که فیلدی داخلش خطا دارد یا آگهی ویرایشی
  // اسپانسر، متن دکمه، تصویر با ابعاد یا اولویت غیرصفر دارد.
  const advancedOpen =
    ['priority', 'sponsor', 'ctaLabel', 'imageUrl', 'imageWidth', 'imageHeight'].some((key) =>
      Boolean(fieldErrors[key]),
    ) || Boolean(ad && (ad.sponsor || ad.ctaLabel || ad.imageUrl || ad.priority))
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [imageNotice, setImageNotice] = useState<string | null>(null)

  const isEditing = Boolean(ad)
  const pending = createAd.isPending || updateAd.isPending
  const busy = pending || uploadImage.isPending
  const error = createAd.error ?? updateAd.error

  const campaignOptions = useMemo(
    () =>
      campaigns
        .filter((campaign) => campaign.advertiserId === advertiserId)
        .map((campaign) => ({
          value: campaign.id,
          label: `${campaign.name} — ${campaign.startsAt.slice(0, 10)} تا ${campaign.endsAt.slice(0, 10)}`,
        })),
    [campaigns, advertiserId],
  )

  const showImage = type !== AD_TYPE.TEXT_LINK

  // ظرفیت جایگاه‌ها در بازه همین کمپین؛ برای آگهی جدید پیش‌بررسی و برای ویرایش
  // فقط نمایشی است (جایگاه‌های فعلی خودشان بخشی از ظرفیت‌اند).
  const availability = useAdAvailability(campaignId || null)
  const capacityByCode = useMemo(() => {
    const map = new Map<string, { booked: number; maxItems: number; full: boolean }>()
    for (const item of availability.data?.placements ?? []) map.set(item.code, item)
    return map
  }, [availability.data])
  const fullSelected = placementCodes.filter((code) => capacityByCode.get(code)?.full)
  const hasQueueWait = !ad && isActive && fullSelected.length > 0

  const togglePlacement = (code: string) => {
    setPlacementCodes((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    )
  }

  const clearImageFieldErrors = () => {
    setFieldErrors((current) => {
      const next = { ...current }
      delete next.imageUrl
      delete next.imageWidth
      delete next.imageHeight
      return next
    })
  }

  // فایل اول در مرورگر اعتبارسنجی می‌شود (نوع، حجم، ابعاد واقعی) و بعد آپلود؛
  // ابعاد برگشتی از سرور همان‌هایی است که در دیتابیس ذخیره می‌شود.
  const handleImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // مقدار ورودی پاک می‌شود تا انتخاب دوباره همان فایل هم رویداد بدهد.
    event.target.value = ''
    if (!file) return

    setImageUploadError(null)
    setImageNotice(null)
    clearImageFieldErrors()

    try {
      await inspectAdImage(file)
    } catch (validationError) {
      setImageUploadError(
        validationError instanceof AdImageError ? validationError.message : 'تصویر انتخابی معتبر نیست',
      )
      return
    }

    uploadImage.mutate(file, {
      onSuccess: (uploaded) => {
        setImageUrl(uploaded.url)
        setImageWidth(String(uploaded.width))
        setImageHeight(String(uploaded.height))
        setImageNotice(`تصویر آپلود شد — ${uploaded.width}×${uploaded.height} پیکسل`)
      },
      onError: (uploadError) => {
        setImageUploadError(uploadError.message || 'آپلود تصویر ناموفق بود')
      },
    })
  }

  const clearImage = () => {
    setImageUrl('')
    setImageWidth('')
    setImageHeight('')
    setImageUploadError(null)
    setImageNotice(null)
    clearImageFieldErrors()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    const width = imageWidth.trim() ? Number(imageWidth) : null
    const height = imageHeight.trim() ? Number(imageHeight) : null

    if (!isEditing && !advertiserId) nextErrors.advertiserId = 'آگهی‌دهنده را انتخاب کنید'
    if (!isEditing && !campaignId) nextErrors.campaignId = 'کمپین را انتخاب کنید'
    if (showImage && imageUrl.trim() && !safeMediaSrc(imageUrl)) {
      nextErrors.imageUrl = 'نشانی تصویر باید با http:// یا https:// شروع شود یا فایل آپلودشده باشد'
    } else if (showImage && imageUrl.trim() && (!width || !height)) {
      nextErrors.imageWidth = 'عرض و ارتفاع تصویر را وارد کنید'
    }
    if (targetUrl.trim() && !safeHttpUrl(targetUrl)) {
      nextErrors.targetUrl = 'نشانی مقصد باید با http:// یا https:// شروع شود'
    }
    if (placementCodes.length === 0) {
      nextErrors.placementCodes = 'حداقل یک جایگاه انتخاب کنید'
    }
    if (hasQueueWait && !queue) {
      nextErrors.placementCodes = 'این جایگاه در بازه کمپین پر است؛ صف انتظار را تأیید کنید یا جایگاه دیگری انتخاب کنید'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload: AdminAdPayload = {
      campaignId,
      type,
      title: title.trim(),
      description: description.trim(),
      sponsor: sponsor.trim(),
      imageUrl: showImage && imageUrl.trim() ? imageUrl.trim() : null,
      imageWidth: showImage && imageUrl.trim() ? width : null,
      imageHeight: showImage && imageUrl.trim() ? height : null,
      targetUrl: targetUrl.trim() || null,
      ctaLabel: ctaLabel.trim(),
      priority: Number(priority) || 0,
      isActive,
      placementCodes,
      queue: queue || undefined,
    }

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (ad) {
      // کمپین آگهی از این فرم تغییر نمی‌کند (کار تب آگهی‌دهندگان است).
      const patch: Partial<AdminAdPayload> & { version: number } = { ...payload, version: ad.version }
      delete patch.campaignId
      updateAd.mutate({ id: ad.id, payload: patch }, { onSuccess, onError })
    } else {
      createAd.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش آگهی' : 'آگهی جدید'}
      description="بعد از ذخیره، بنر حداکثر حدود یک دقیقه بعد در همهٔ جایگاه‌های انتخاب‌شده دیده می‌شود."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="ad-form" className="btn btn--primary" disabled={busy}>
            {pending ? 'در حال ذخیره…' : 'ذخیره آگهی'}
          </button>
        </>
      }
    >
      <form id="ad-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={AD_FIELD_LABELS}
            shown={['advertiserId', 'campaignId', 'priority', 'title', 'sponsor', 'description', 'targetUrl', 'imageUrl', 'imageWidth', 'imageHeight', 'ctaLabel', 'placementCodes']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <SelectField
          id="ad-advertiser"
          label="آگهی‌دهنده"
          value={advertiserId}
          onChange={(event) => {
            setAdvertiserId(event.target.value)
            setCampaignId('')
          }}
          options={advertisers.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="انتخاب آگهی‌دهنده"
          error={fieldErrors.advertiserId}
          disabled={isEditing}
          required
        />

        <SelectField
          id="ad-campaign"
          label="کمپین"
          value={campaignId}
          onChange={(event) => setCampaignId(event.target.value)}
          options={campaignOptions}
          placeholder={campaignOptions.length ? 'انتخاب کمپین' : 'برای این آگهی‌دهنده کمپینی نیست'}
          error={fieldErrors.campaignId}
          hint={isEditing ? 'بازه و وضعیت کمپین از تب «آگهی‌دهندگان» تغییر می‌کند.' : undefined}
          disabled={isEditing}
          required
        />

        <SelectField
          id="ad-type"
          label="قالب نمایش"
          value={type}
          onChange={(event) => setType(event.target.value as AdType)}
          options={AD_TYPES.map((value) => ({ value, label: AD_TYPE_LABELS[value] }))}
          required
          hint="قالب باید با جایگاه انتخاب‌شده سازگار باشد."
        />

        <FormField
          id="ad-title"
          label="عنوان"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={fieldErrors.title}
          maxLength={200}
          hint="اختیاری؛ اگر خالی بماند تصویر یا نام اسپانسر نمایش داده می‌شود."
        />

        <div className="form-grid--full">
          <TextareaField
            id="ad-description"
            label="توضیح کوتاه"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            error={fieldErrors.description}
            maxLength={600}
          />
        </div>

        <div className="form-grid--full">
          <FormField
            id="ad-target"
            label="نشانی مقصد"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            error={fieldErrors.targetUrl}
            dir="ltr"
            placeholder="https://client.se/campaign"
            hint="اختیاری؛ بدون لینک، تبلیغ فقط نمایش داده می‌شود و کلیک ثبت نمی‌کند."
          />
        </div>

        {showImage && (
          <>
            <div className="form-grid--full">
              <div className="ad-image-picker">
                <div className="ad-image-picker__preview">
                  {safeMediaSrc(imageUrl) ? (
                    <img
                      src={safeMediaSrc(imageUrl)!}
                      alt="پیش‌نمایش تصویر آگهی"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="ad-image-picker__empty">پیش‌نمایش تصویر</span>
                  )}
                </div>

                <div className="ad-image-picker__body">
                  <span className="field__label">فایل تصویر</span>
                  <p className="field__hint">
                    PNG، JPEG یا WebP — حداکثر ۲ مگابایت و ۴۰۹۶ پیکسل در هر بُعد. ابعاد واقعی خودکار پر می‌شود.
                  </p>

                  <input
                    ref={fileInputRef}
                    id="ad-image-file"
                    className="sr-only"
                    type="file"
                    accept={AD_IMAGE_ACCEPT}
                    onChange={handleImageFile}
                    disabled={busy}
                  />

                  <div className="ad-image-picker__actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={busy}
                    >
                      {uploadImage.isPending
                        ? 'در حال آپلود…'
                        : imageUrl.trim()
                          ? 'جایگزینی فایل'
                          : 'انتخاب فایل'}
                    </button>
                    {imageUrl.trim() && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={clearImage}
                        disabled={busy}
                      >
                        حذف تصویر
                      </button>
                    )}
                  </div>

                  {imageUploadError && (
                    <p className="field__error" role="alert">
                      {imageUploadError}
                    </p>
                  )}
                  {imageNotice && <p className="field__hint ad-image-picker__notice">{imageNotice}</p>}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="form-grid--full">
          <AdvancedSection defaultOpen={advancedOpen}>
            <FormField
              id="ad-priority"
              label="اولویت"
              type="number"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              error={fieldErrors.priority}
              hint="عدد بزرگ‌تر زودتر نمایش داده می‌شود."
            />

            <FormField
              id="ad-sponsor"
              label="نام نمایشی اسپانسر"
              value={sponsor}
              onChange={(event) => setSponsor(event.target.value)}
              error={fieldErrors.sponsor}
              maxLength={120}
              hint="در کارت و لینک، کنار برچسب «تبلیغ» نشان داده می‌شود."
            />

            <FormField
              id="ad-cta"
              label="متن دکمه (اختیاری)"
              value={ctaLabel}
              onChange={(event) => setCtaLabel(event.target.value)}
              error={fieldErrors.ctaLabel}
              maxLength={40}
              placeholder="اطلاعات بیشتر"
            />

            {showImage && (
              <>
                        <div className="form-grid--full">
                          <FormField
                            id="ad-image"
                            label="یا نشانی تصویر"
                            value={imageUrl}
                            onChange={(event) => {
                              setImageUrl(event.target.value)
                              setImageNotice(null)
                              setImageUploadError(null)
                              clearImageFieldErrors()
                            }}
                            error={fieldErrors.imageUrl}
                            dir="ltr"
                            placeholder="https://cdn.example.se/banner.jpg"
                            hint="اختیاری؛ آپلود فایل همین مقدار را پر می‌کند. بدون تصویر هم تبلیغ منتشر می‌شود."
                          />
                        </div>

                        <FormField
                          id="ad-image-width"
                          label="عرض تصویر (px)"
                          type="number"
                          value={imageWidth}
                          onChange={(event) => setImageWidth(event.target.value)}
                          error={fieldErrors.imageWidth}
                          min={1}
                          hint="با آپلود فایل خودکار پر می‌شود."
                        />

                        <FormField
                          id="ad-image-height"
                          label="ارتفاع تصویر (px)"
                          type="number"
                          value={imageHeight}
                          onChange={(event) => setImageHeight(event.target.value)}
                          error={fieldErrors.imageHeight}
                          min={1}
                        />
              </>
            )}
          </AdvancedSection>
        </div>

        <div className="field">
          <span className="field__label">انتشار</span>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <span>آگهی فعال باشد</span>
          </label>
          <p className="field__hint">آگهی خاموش در هیچ جایگاهی نمایش داده نمی‌شود.</p>
        </div>

                  <div className="form-grid--full field">
          <div className="ad-placement-head">
            <span className="field__label">
              جایگاه‌های نمایش
              <span className="field__required" aria-hidden="true">
                *
              </span>
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() =>
                setPlacementCodes(
                  placements
                    .filter((placement) => !capacityByCode.get(placement.code)?.full)
                    .map((placement) => placement.code),
                )
              }
              disabled={placements.length === 0 || availability.isPending}
            >
              فقط جایگاه‌های خالی
            </button>
          </div>
          {availability.isPending && campaignId && (
            <p className="field__hint">در حال بررسی ظرفیت جایگاه‌ها…</p>
          )}
          {availability.isError && (
            <p className="field__hint">بررسی ظرفیت ممکن نشد؛ ذخیره همچنان سمت سرور کنترل می‌شود.</p>
          )}

          {placements.length === 0 ? (
            <p className="field__hint">هیچ جایگاهی ثبت نشده است؛ ابتدا تب «جایگاه‌ها» را بررسی کنید.</p>
          ) : (
            <div className="checkbox-grid">
              {placements.map((placement) => {
                const checked = placementCodes.includes(placement.code)
                const accepts = placementAccepts(placement.code, type)
                const capacity = capacityByCode.get(placement.code)

                return (
                  <label
                    key={placement.code}
                    className={`checkbox-card ${checked ? 'is-checked' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePlacement(placement.code)}
                    />
                    <span className="checkbox-card__text">
                      <span>{placement.label}</span>
                      <span className="checkbox-card__code">
                        {placement.code} — {placementPagesLabel(placement.code)}
                      </span>
                      {capacity && (
                        <span className={`field__hint${capacity.full ? ' checkbox-card__capacity--full' : ''}`}>
                          ظرفیت این کمپین: {capacity.booked} از {capacity.maxItems}
                          {capacity.full ? ' — پر (نیازمند صف انتظار)' : ''}
                        </span>
                      )}
                      {accepts === false && (
                        <span className="field__error">
                          این جایگاه {AD_TYPE_LABELS[type]} را نمایش نمی‌دهد
                        </span>
                      )}
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          {hasQueueWait && (
            <label className="checkbox">
              <input type="checkbox" checked={queue} onChange={(event) => setQueue(event.target.checked)} />
              <span>
                این آگهی را برای جایگاه پر به صف انتظار بسپار؛ با آزاد شدن ظرفیت خودکار فعال می‌شود.
              </span>
            </label>
          )}
          {queue && fullSelected.length > 0 && (
            <p className="field__hint">
              {fullSelected.length} جایگاه در صف انتظار ثبت می‌شود و تا آزاد شدن جا نمایش داده نمی‌شود.
            </p>
          )}
          {fieldErrors.placementCodes && <p className="field__error">{fieldErrors.placementCodes}</p>}
        </div>
      </form>
    </Modal>
  )
}
