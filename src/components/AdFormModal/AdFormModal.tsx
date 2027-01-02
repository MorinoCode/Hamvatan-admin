import './AdFormModal.css'
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import {
  AD_TYPE,
  AD_TYPE_LABELS,
  AD_TYPES,
  groupPlacementsByPage,
  placementAccepts,
} from '@/constants/ads'
import { useCreateAd, useUpdateAd, useUploadAdImage } from '@/hooks/useAdminAds'
import { useAdAvailability, type AdAvailabilityRange } from '@/hooks/useAdOps'
import { AdImageError, inspectAdImage } from '@/lib/creativeImage'
import { AD_FIELD_LABELS } from '@/lib/fieldLabels'
import { ApiError } from '@/services/apiClient'
import type {
  AdminAd,
  AdminAdPayload,
  AdminAdvertiser,
  AdminPlacement,
  AdType,
  FieldErrors,
} from '@/types'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'
import AdAdvancedFields from './AdAdvancedFields'
import AdImagePicker from './AdImagePicker'
import AdPlacementSelector from './AdPlacementSelector'
import { DURATION_OPTIONS, dateInputFromOffset, toIsoRange } from './adFormHelpers'

interface AdFormModalProps {
  open: boolean
  ad: AdminAd | null
  advertisers: AdminAdvertiser[]
  placements: AdminPlacement[]
  onClose: () => void
}

/**
 * فرم یک‌مرحله‌ای ثبت و ویرایش تبلیغ:
 * نام مشتری، بازهٔ نمایش، محتوای بنر و جایگاه‌ها در یک درخواست اتمیک به سرور
 * ارسال می‌شوند و ظرفیت هر جایگاه به‌صورت زنده برای همان بازه بررسی می‌شود.
 */
export default function AdFormModal({ open, ...rest }: AdFormModalProps) {
  if (!open) return null
  return <AdForm {...rest} />
}

function AdForm({ ad, advertisers, placements, onClose }: Omit<AdFormModalProps, 'open'>) {
  const createAd = useCreateAd()
  const updateAd = useUpdateAd()
  const uploadImage = useUploadAdImage()

  const isEditing = Boolean(ad)

  // مشتری و بازهٔ نمایش
  const [advertiserName, setAdvertiserName] = useState(ad?.advertiser.name ?? '')
  const [duration, setDuration] = useState(isEditing ? 'custom' : '30')
  const [startDate, setStartDate] = useState(() =>
    ad ? ad.campaign.startsAt.slice(0, 10) : dateInputFromOffset(0),
  )
  const [endDate, setEndDate] = useState(() =>
    ad ? ad.campaign.endsAt.slice(0, 10) : dateInputFromOffset(30),
  )

  // محتوای تبلیغ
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
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const [imageNotice, setImageNotice] = useState<string | null>(null)

  const advancedOpen =
    ['priority', 'sponsor', 'ctaLabel', 'description', 'imageUrl', 'imageWidth', 'imageHeight'].some((key) =>
      Boolean(fieldErrors[key]),
    ) || Boolean(ad && (ad.sponsor || ad.ctaLabel || ad.description || ad.priority))

  const pending = createAd.isPending || updateAd.isPending
  const busy = pending || uploadImage.isPending
  const errorMessage = createAd.error?.message ?? updateAd.error?.message

  const effectiveRange = useMemo<AdAvailabilityRange | null>(() => {
    if (!isEditing && duration !== 'custom') {
      const days = Number(duration) || 30
      const range = toIsoRange(dateInputFromOffset(0), dateInputFromOffset(days))
      return range ? { ...range } : null
    }
    const range = toIsoRange(startDate, endDate)
    if (!range) return null
    return ad ? { ...range, excludeAdId: ad.id } : range
  }, [isEditing, duration, startDate, endDate, ad])

  const showImage = type !== AD_TYPE.TEXT_LINK
  const visiblePlacements = useMemo(
    () =>
      placements.filter(
        (placement) =>
          placementAccepts(placement.code, type) !== false || placementCodes.includes(placement.code),
      ),
    [placements, type, placementCodes],
  )
  const groupedPlacements = useMemo(
    () => groupPlacementsByPage(visiblePlacements),
    [visiblePlacements],
  )
  const availability = useAdAvailability(effectiveRange)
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

  const handleImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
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

    if (advertiserName.trim().length < 2) {
      nextErrors.advertiserName = 'نام مشتری را وارد کنید'
    }

    const resolvedRange =
      !isEditing && duration !== 'custom'
        ? toIsoRange(dateInputFromOffset(0), dateInputFromOffset(Number(duration) || 30))
        : toIsoRange(startDate, endDate)

    if (!resolvedRange) {
      nextErrors.endsAt = 'تاریخ پایان باید بعد از تاریخ شروع باشد'
    }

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
      nextErrors.placementCodes = 'ظرفیت این جایگاه پر است؛ صف انتظار را تأیید کنید یا جایگاه دیگری انتخاب کنید'
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length || !resolvedRange) return

    const payload: AdminAdPayload = {
      advertiserName: advertiserName.trim(),
      startsAt: resolvedRange.startsAt,
      endsAt: resolvedRange.endsAt,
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
      updateAd.mutate({ id: ad.id, payload: { ...payload, version: ad.version } }, { onSuccess, onError })
    } else {
      createAd.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      size="lg"
      title={isEditing ? 'ویرایش تبلیغ' : 'تبلیغ جدید'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="ad-form" className="btn btn--primary" disabled={busy}>
            {pending ? 'در حال ذخیره…' : isEditing ? 'ذخیره تغییرات' : 'ذخیره و انتشار'}
          </button>
        </>
      }
    >
      <form id="ad-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={AD_FIELD_LABELS}
            shown={[
              'advertiserName',
              'startsAt',
              'endsAt',
              'priority',
              'title',
              'sponsor',
              'description',
              'targetUrl',
              'imageUrl',
              'imageWidth',
              'imageHeight',
              'ctaLabel',
              'placementCodes',
            ]}
          >
            {errorMessage}
          </FormAlert>
        </div>

        <div className={isEditing ? 'field form-grid--full' : 'field'}>
          <label className="field__label" htmlFor="ad-customer-name">
            نام مشتری
            <span className="field__required" aria-hidden="true">*</span>
          </label>
          <input
            id="ad-customer-name"
            list="ad-existing-advertisers"
            className={`field__control${fieldErrors.advertiserName ? ' field__control--invalid' : ''}`}
            value={advertiserName}
            onChange={(event) => setAdvertiserName(event.target.value)}
            placeholder="مثلاً: رستوران شیراز"
            maxLength={120}
            required
          />
          {advertisers.length > 0 && (
            <datalist id="ad-existing-advertisers">
              {advertisers.map((item) => (
                <option key={item.id} value={item.name} />
              ))}
            </datalist>
          )}
          {fieldErrors.advertiserName && (
            <span className="field__error">{fieldErrors.advertiserName}</span>
          )}
        </div>

        {!isEditing && (
          <SelectField
            id="ad-duration"
            label="مدت نمایش"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            options={DURATION_OPTIONS}
            required
          />
        )}

        {(isEditing || duration === 'custom') && (
          <>
            <FormField
              id="ad-start-date"
              label="از تاریخ"
              type="date"
              dir="ltr"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              error={fieldErrors.startsAt}
              required
            />
            <FormField
              id="ad-end-date"
              label="تا تاریخ"
              type="date"
              dir="ltr"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              error={fieldErrors.endsAt}
              required
            />
          </>
        )}

        <SelectField
          id="ad-type"
          label="قالب نمایش"
          value={type}
          onChange={(event) => setType(event.target.value as AdType)}
          options={AD_TYPES.map((value) => ({ value, label: AD_TYPE_LABELS[value] }))}
          required
        />

        <FormField
          id="ad-title"
          label="عنوان"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={fieldErrors.title}
          maxLength={200}
        />

        <div className="form-grid--full">
          <FormField
            id="ad-target"
            label="لینک مقصد (اختیاری)"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            error={fieldErrors.targetUrl}
            dir="ltr"
            placeholder="https://client.se"
          />
        </div>

        {showImage && (
          <AdImagePicker
            imageUrl={imageUrl}
            busy={busy}
            uploading={uploadImage.isPending}
            uploadError={imageUploadError}
            notice={imageNotice}
            onSelectFile={handleImageFile}
            onClear={clearImage}
          />
        )}

        <AdPlacementSelector
          type={type}
          groupedPlacements={groupedPlacements}
          visibleCount={visiblePlacements.length}
          placementCodes={placementCodes}
          capacityByCode={capacityByCode}
          availabilityPending={availability.isPending}
          hasQueueWait={hasQueueWait}
          queue={queue}
          error={fieldErrors.placementCodes}
          onToggle={togglePlacement}
          onSelectAvailableOnly={() =>
            setPlacementCodes(
              placements
                .filter(
                  (placement) =>
                    placementAccepts(placement.code, type) !== false &&
                    !capacityByCode.get(placement.code)?.full,
                )
                .map((placement) => placement.code),
            )
          }
          onQueueChange={setQueue}
        />

        <AdAdvancedFields
          defaultOpen={advancedOpen}
          showImage={showImage}
          description={description}
          priority={priority}
          sponsor={sponsor}
          ctaLabel={ctaLabel}
          imageUrl={imageUrl}
          imageWidth={imageWidth}
          imageHeight={imageHeight}
          isActive={isActive}
          fieldErrors={fieldErrors}
          onDescriptionChange={setDescription}
          onPriorityChange={setPriority}
          onSponsorChange={setSponsor}
          onCtaLabelChange={setCtaLabel}
          onImageUrlChange={(value) => {
            setImageUrl(value)
            setImageNotice(null)
            setImageUploadError(null)
            clearImageFieldErrors()
          }}
          onImageWidthChange={setImageWidth}
          onImageHeightChange={setImageHeight}
          onIsActiveChange={setIsActive}
        />
      </form>
    </Modal>
  )
}
