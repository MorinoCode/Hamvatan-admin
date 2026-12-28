import { useRef, type ChangeEvent } from 'react'
import { AD_IMAGE_ACCEPT } from '@/lib/creativeImage'
import { safeMediaSrc } from '@/utils/safeUrl'

interface AdImagePickerProps {
  imageUrl: string
  busy: boolean
  uploading: boolean
  uploadError: string | null
  notice: string | null
  onSelectFile: (event: ChangeEvent<HTMLInputElement>) => void
  onClear: () => void
}

export default function AdImagePicker({
  imageUrl,
  busy,
  uploading,
  uploadError,
  notice,
  onSelectFile,
  onClear,
}: AdImagePickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewSrc = safeMediaSrc(imageUrl)

  return (
    <div className="form-grid--full">
      <div className="ad-image-picker">
        <div className="ad-image-picker__preview">
          {previewSrc ? (
            <img src={previewSrc} alt="پیش‌نمایش تصویر آگهی" referrerPolicy="no-referrer" />
          ) : (
            <span className="ad-image-picker__empty">پیش‌نمایش تصویر</span>
          )}
        </div>

        <div className="ad-image-picker__body">
          <span className="field__label">تصویر تبلیغ</span>
          <p className="field__hint">PNG، JPEG یا WebP — حداکثر ۲ مگابایت</p>

          <input
            ref={fileInputRef}
            id="ad-image-file"
            className="sr-only"
            type="file"
            accept={AD_IMAGE_ACCEPT}
            onChange={onSelectFile}
            disabled={busy}
          />

          <div className="ad-image-picker__actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
            >
              {uploading ? 'در حال آپلود…' : imageUrl.trim() ? 'جایگزینی فایل' : 'انتخاب فایل'}
            </button>
            {imageUrl.trim() && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={onClear}
                disabled={busy}
              >
                حذف تصویر
              </button>
            )}
          </div>

          {uploadError && (
            <p className="field__error" role="alert">
              {uploadError}
            </p>
          )}
          {notice && <p className="field__hint ad-image-picker__notice">{notice}</p>}
        </div>
      </div>
    </div>
  )
}
