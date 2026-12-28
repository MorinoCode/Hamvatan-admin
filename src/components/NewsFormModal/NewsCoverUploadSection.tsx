import { useRef, useState, type ChangeEvent } from 'react'
import { AD_IMAGE_ACCEPT, AD_IMAGE_MAX_BYTES, hasValidImageMagic } from '@/lib/creativeImage'
import { uploadNewsImage } from '@/services/adminService'
import { safeMediaSrc } from '@/utils/safeUrl'

const COVER_ACCEPT = AD_IMAGE_ACCEPT.split(',')
const COVER_MAX_BYTES = AD_IMAGE_MAX_BYTES
// همان کف سرور: کاور در og:image/twitter:image و image sitemap هم می‌رود، پس
// عرض کمتر از این هم در کارت شبکه‌های اجتماعی و هم در نتایج تصویری کم‌ارزش است.
const COVER_MIN_WIDTH = 1200

/** عرض واقعی فایل قبل از آپلود؛ اگر مرورگر نتواند بخواند، سرور تصمیم می‌گیرد. */
async function imageWidth(file: File): Promise<number | null> {
  if (typeof createImageBitmap !== 'function') return null
  try {
    const bitmap = await createImageBitmap(file)
    const { width } = bitmap
    bitmap.close?.()
    return width
  } catch {
    return null
  }
}

interface NewsCoverUploadSectionProps {
  coverImageUrl: string
  imageAlt: string
  fieldError?: string
  onChangeCover: (url: string) => void
  onRemoveCover: () => void
}

export default function NewsCoverUploadSection({
  coverImageUrl,
  imageAlt,
  fieldError,
  onChangeCover,
  onRemoveCover,
}: NewsCoverUploadSectionProps) {
  const [coverUploading, setCoverUploading] = useState(false)
  const [coverError, setCoverError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const uploadCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // ورودی پس از هر انتخاب خالی می‌شود تا انتخاب دوبارهٔ همان فایل هم رویداد بدهد.
    event.target.value = ''
    if (!file) return

    if (!COVER_ACCEPT.includes(file.type)) {
      setCoverError('فقط تصویر PNG، JPEG یا WebP مجاز است')
      return
    }
    if (file.size > COVER_MAX_BYTES) {
      setCoverError('حجم تصویر بیشتر از ۲ مگابایت است')
      return
    }
    if (!(await hasValidImageMagic(file))) {
      setCoverError('محتوای فایل با نوع تصویر PNG، JPEG یا WebP هم‌خوانی ندارد')
      return
    }
    const width = await imageWidth(file)
    if (width !== null && width < COVER_MIN_WIDTH) {
      setCoverError(`عرض تصویر باید حداقل ${COVER_MIN_WIDTH} پیکسل باشد (این تصویر ${width} پیکسل است)`)
      return
    }

    setCoverError(null)
    setCoverUploading(true)
    try {
      const uploaded = await uploadNewsImage(file)
      onChangeCover(uploaded.url)
    } catch (uploadError) {
      setCoverError((uploadError as Error).message)
    } finally {
      setCoverUploading(false)
    }
  }

  return (
    <div className="form-grid--full">
      <div className="news-cover">
        <span className="field__label">تصویر منتخب (اختیاری)</span>
        {safeMediaSrc(coverImageUrl) ? (
          <div className="news-cover__preview">
            <img
              src={safeMediaSrc(coverImageUrl)!}
              alt={imageAlt.trim() || 'پیش‌نمایش تصویر خبر'}
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <p className="news-cover__empty">
            بدون تصویر: هنگام اشتراک‌گذاری این خبر در شبکه‌های اجتماعی و در نتایج جست‌وجو تصویری نمایش داده نمی‌شود.
          </p>
        )}
        <div className="news-cover__actions">
          <input
            ref={coverInputRef}
            type="file"
            accept={COVER_ACCEPT.join(',')}
            hidden
            onChange={uploadCover}
          />
          <button
            type="button"
            className="btn btn--ghost"
            disabled={coverUploading}
            onClick={() => coverInputRef.current?.click()}
          >
            {coverUploading ? 'در حال آپلود…' : coverImageUrl ? 'تغییر تصویر' : 'انتخاب تصویر'}
          </button>
          {coverImageUrl && (
            <button type="button" className="btn btn--ghost" onClick={onRemoveCover}>
              حذف تصویر
            </button>
          )}
        </div>
        <p className="field__hint">
          PNG، JPEG یا WebP تا ۲ مگابایت و عرض حداقل ۱۲۰۰ پیکسل (نسبت ۱۶:۹ بهترین
          نتیجه را دارد). همین تصویر هنگام اشتراک‌گذاری خبر در شبکه‌های اجتماعی
          و در نتایج جست‌وجو نمایش داده می‌شود.
        </p>
        {(coverError || fieldError) && (
          <p className="news-cover__error">{coverError ?? fieldError}</p>
        )}
      </div>
    </div>
  )
}
