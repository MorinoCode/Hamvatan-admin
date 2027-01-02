import { useRef, type ChangeEvent } from 'react'
import { LOGO_ACCEPT } from '@/lib/businessLogo'
import { safeMediaSrc } from '@/utils/safeUrl'

interface BusinessLogoPickerProps {
  logoUrl: string
  busy: boolean
  uploading: boolean
  error: string | null
  notice: string | null
  onSelectFile: (event: ChangeEvent<HTMLInputElement>) => void
  onClear: () => void
}

export default function BusinessLogoPicker({
  logoUrl,
  busy,
  uploading,
  error,
  notice,
  onSelectFile,
  onClear,
}: BusinessLogoPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewSrc = safeMediaSrc(logoUrl)

  return (
    <div className="form-grid--full">
      <div className="business-logo-picker">
        <div className="business-logo-picker__preview">
          {previewSrc ? (
            <img src={previewSrc} alt="پیش‌نمایش لوگو" referrerPolicy="no-referrer" />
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
            onChange={onSelectFile}
            disabled={busy}
          />

          <div className="business-logo-picker__actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
            >
              {uploading ? 'در حال آپلود…' : logoUrl.trim() ? 'جایگزینی فایل' : 'انتخاب فایل'}
            </button>
            {logoUrl.trim() && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={onClear} disabled={busy}>
                حذف لوگو
              </button>
            )}
          </div>

          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
          {notice && <p className="field__hint business-logo-picker__notice">{notice}</p>}
        </div>
      </div>
    </div>
  )
}
