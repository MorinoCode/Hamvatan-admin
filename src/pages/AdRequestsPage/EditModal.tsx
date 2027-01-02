import { useRef, useState, type ChangeEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { AD_TYPE_LABELS, AD_TYPES } from '@/constants/ads'
import { useUpdateAdRequestContent } from '@/hooks/useAdminAdRequests'
import { useUploadAdImage } from '@/hooks/useAdminAds'
import { usePlacements } from '@/hooks/usePlacements'
import { AD_IMAGE_ACCEPT, AdImageError, inspectAdImage } from '@/lib/creativeImage'
import { safeMediaSrc } from '@/utils/safeUrl'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminAdRequest, AdType } from '@/types'
import { AD_REQUEST_FIELD_LABELS, contentFrom } from './adRequestShared'

interface EditModalProps {
  item: AdminAdRequest
  onClose: () => void
}

/** مودال ویرایش محتوای درخواست: مشخصات تماس، جایگاه/قالب، متن و تصویر آگهی. */
export default function EditModal({ item: editing, onClose }: EditModalProps) {
  const placements = usePlacements()
  const updateContent = useUpdateAdRequestContent()
  const uploadImage = useUploadAdImage()
  const [content, setContent] = useState(() => contentFrom(editing))
  const [imageUploadError, setImageUploadError] = useState<string | null>(null)
  const imageFileRef = useRef<HTMLInputElement>(null)

  const submitContent = () => {
    updateContent.mutate(
      { id: editing.id, payload: { ...content, version: editing.version } },
      { onSuccess: onClose },
    )
  }

  const handleRequestImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImageUploadError(null)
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
        // به‌روزرسانی تابعی: کاربر می‌تواند حین آپلود فیلدهای دیگر را عوض کند و
        // نتیجه نباید آن ویرایش‌ها را با نسخهٔ لحظهٔ شروع آپلود بازنویسی کند.
        setContent((current) => ({
          ...current,
          imageUrl: uploaded.url,
          imageWidth: uploaded.width,
          imageHeight: uploaded.height,
        }))
      },
      onError: (uploadError) => setImageUploadError(uploadError.message),
    })
  }

  return (
    <Modal
      open
      title="ویرایش محتوای درخواست"
      size="lg"
      onClose={() => (updateContent.isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="button" className="btn btn--primary" onClick={submitContent} disabled={updateContent.isPending}>
            {updateContent.isPending ? 'در حال ذخیره…' : 'ذخیره'}
          </button>
        </>
      }
    >
      <div className="stack">
        <FormAlert
          fields={Object.fromEntries(
            Object.entries(fieldErrorsFrom(updateContent.error)).filter(
              ([field]) => field !== 'version',
            ),
          )}
          fieldLabels={AD_REQUEST_FIELD_LABELS}
        >
          {updateContent.error?.message}
        </FormAlert>
        {'version' in fieldErrorsFrom(updateContent.error) && (
          <FormAlert>این درخواست هم‌زمان تغییر کرده است؛ صفحه را تازه کنید.</FormAlert>
        )}
        <div className="form-grid">
          <FormField
            id="edit-advertiser"
            label="نام برند"
            value={content.advertiserName}
            onChange={(event) => setContent({ ...content, advertiserName: event.target.value })}
            required
          />
          <FormField
            id="edit-contact-name"
            label="نام تماس"
            value={content.contactName}
            onChange={(event) => setContent({ ...content, contactName: event.target.value })}
            required
          />
          <FormField
            id="edit-contact-email"
            label="ایمیل تماس"
            type="email"
            dir="ltr"
            value={content.contactEmail}
            onChange={(event) => setContent({ ...content, contactEmail: event.target.value })}
            hint="اختیاری؛ اگر تلفن وارد شده باشد."
          />
          <FormField
            id="edit-contact-phone"
            label="تلفن تماس"
            type="tel"
            dir="ltr"
            value={content.contactPhone}
            onChange={(event) => setContent({ ...content, contactPhone: event.target.value })}
            hint="حداقل یکی از ایمیل یا تلفن لازم است."
          />
          <div className="form-grid--full">
            <TextareaField
              id="edit-message"
              label="پیام درخواست‌دهنده"
              value={content.message}
              onChange={(event) => setContent({ ...content, message: event.target.value })}
              rows={2}
            />
          </div>
          <SelectField
            id="edit-placement"
            label="جایگاه"
            value={content.placementCode}
            onChange={(event) => setContent({ ...content, placementCode: event.target.value })}
            options={(placements.data ?? []).map((item) => ({ value: item.code, label: item.label }))}
            placeholder="انتخاب جایگاه…"
          />
          <SelectField
            id="edit-type"
            label="قالب"
            value={content.type}
            onChange={(event) => setContent({ ...content, type: event.target.value as AdType })}
            options={AD_TYPES.map((value) => ({ value, label: AD_TYPE_LABELS[value] }))}
          />
          <FormField
            id="edit-title"
            label="عنوان"
            value={content.title}
            onChange={(event) => setContent({ ...content, title: event.target.value })}
          />
          <FormField
            id="edit-target"
            label="نشانی مقصد"
            dir="ltr"
            value={content.targetUrl}
            onChange={(event) => setContent({ ...content, targetUrl: event.target.value })}
          />
          <FormField
            id="edit-cta"
            label="متن دکمه"
            value={content.ctaLabel}
            onChange={(event) => setContent({ ...content, ctaLabel: event.target.value })}
          />
          <div className="form-grid--full">
            <div className="ad-image-picker">
              <div className="ad-image-picker__preview">
                {safeMediaSrc(content.imageUrl) ? (
                  <img
                    src={safeMediaSrc(content.imageUrl)!}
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
                  PNG، JPEG یا WebP — حداکثر ۲ مگابایت. ابعاد واقعی خودکار پر می‌شود.
                </p>
                <input
                  ref={imageFileRef}
                  className="sr-only"
                  type="file"
                  accept={AD_IMAGE_ACCEPT}
                  onChange={(event) => void handleRequestImage(event)}
                  disabled={uploadImage.isPending}
                />
                <div className="ad-image-picker__actions">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => imageFileRef.current?.click()}
                    disabled={uploadImage.isPending}
                  >
                    {uploadImage.isPending ? 'در حال آپلود…' : content.imageUrl ? 'جایگزینی فایل' : 'انتخاب فایل'}
                  </button>
                  {content.imageUrl && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() =>
                        setContent({ ...content, imageUrl: null, imageWidth: null, imageHeight: null })
                      }
                      disabled={uploadImage.isPending}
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
              </div>
            </div>
          </div>
          <FormField
            id="edit-image"
            label="یا نشانی تصویر"
            dir="ltr"
            value={content.imageUrl ?? ''}
            onChange={(event) => setContent({ ...content, imageUrl: event.target.value.trim() || null })}
          />
          <FormField
            id="edit-image-width"
            label="عرض تصویر"
            type="number"
            min={1}
            value={content.imageWidth ? String(content.imageWidth) : ''}
            onChange={(event) =>
              setContent({ ...content, imageWidth: event.target.value ? Number(event.target.value) : null })
            }
          />
          <FormField
            id="edit-image-height"
            label="ارتفاع تصویر"
            type="number"
            min={1}
            value={content.imageHeight ? String(content.imageHeight) : ''}
            onChange={(event) =>
              setContent({ ...content, imageHeight: event.target.value ? Number(event.target.value) : null })
            }
          />
        </div>
        <TextareaField
          id="edit-description"
          label="توضیح"
          value={content.description}
          onChange={(event) => setContent({ ...content, description: event.target.value })}
          rows={3}
        />
        {safeMediaSrc(content.imageUrl) && (
          <img className="ad-requests-summary__image" src={safeMediaSrc(content.imageUrl)!} alt="" />
        )}
      </div>
    </Modal>
  )
}
