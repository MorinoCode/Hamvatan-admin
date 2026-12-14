// اعتبارسنجی سمت کلاینت تصویر آگهی؛ سرور همین قواعد را دوباره اعمال می‌کند.
// مقادیر باید با `backend/src/config.js` و `backend/src/routes/media.js` هم‌خوان بمانند.
export const AD_IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp'
export const AD_IMAGE_MAX_BYTES = 2 * 1024 * 1024
export const AD_IMAGE_MAX_DIMENSION = 4096

const ALLOWED_TYPES = new Set(AD_IMAGE_ACCEPT.split(','))

export class AdImageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AdImageError'
  }
}

function readDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new AdImageError('ابعاد تصویر خوانده نشد'))
        return
      }
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new AdImageError('فایل تصویر خوانده نشد؛ ممکن است آسیب‌دیده باشد'))
    }

    image.src = objectUrl
  })
}

/**
 * قبل از آپلود: نوع، حجم و ابعاد واقعی فایل را بررسی می‌کند تا درخواست
 * بی‌مورد به سرور نرود. خروجی، ابعاد واقعی تصویر است.
 */
export async function inspectAdImage(file: File): Promise<{ width: number; height: number }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new AdImageError('فقط تصویر PNG، JPEG یا WebP مجاز است')
  }
  if (file.size === 0) {
    throw new AdImageError('فایل انتخابی خالی است')
  }
  if (file.size > AD_IMAGE_MAX_BYTES) {
    throw new AdImageError('حجم تصویر بیشتر از ۲ مگابایت است')
  }

  const { width, height } = await readDimensions(file)
  if (width > AD_IMAGE_MAX_DIMENSION || height > AD_IMAGE_MAX_DIMENSION) {
    throw new AdImageError(
      `ابعاد تصویر باید حداکثر ${AD_IMAGE_MAX_DIMENSION}×${AD_IMAGE_MAX_DIMENSION} پیکسل باشد (این تصویر ${width}×${height} است)`,
    )
  }

  return { width, height }
}
