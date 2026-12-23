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

export interface InspectAdImageOptions {
  minWidth?: number
}

function matchesMagicBytes(bytes: Uint8Array, mime: string): boolean {
  if (mime === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    )
  }
  if (mime === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  }
  if (mime === 'image/webp') {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    )
  }
  return false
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

export async function hasValidImageMagic(file: File): Promise<boolean> {
  if (!ALLOWED_TYPES.has(file.type) || file.size === 0) return false
  const headerBuffer = await file.slice(0, 12).arrayBuffer()
  return matchesMagicBytes(new Uint8Array(headerBuffer), file.type)
}

/**
 * قبل از آپلود: نوع، امضای بایت، حجم و ابعاد واقعی فایل را بررسی می‌کند تا درخواست
 * بی‌مورد به سرور نرود. خروجی، ابعاد واقعی تصویر است.
 */
export async function inspectAdImage(
  file: File,
  options: InspectAdImageOptions = {},
): Promise<{ width: number; height: number }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new AdImageError('فقط تصویر PNG، JPEG یا WebP مجاز است')
  }
  if (file.size === 0) {
    throw new AdImageError('فایل انتخابی خالی است')
  }
  if (file.size > AD_IMAGE_MAX_BYTES) {
    throw new AdImageError('حجم تصویر بیشتر از ۲ مگابایت است')
  }

  if (!(await hasValidImageMagic(file))) {
    throw new AdImageError('محتوای فایل با نوع تصویر PNG، JPEG یا WebP هم‌خوانی ندارد')
  }

  const { width, height } = await readDimensions(file)
  if (width > AD_IMAGE_MAX_DIMENSION || height > AD_IMAGE_MAX_DIMENSION) {
    throw new AdImageError(
      `ابعاد تصویر باید حداکثر ${AD_IMAGE_MAX_DIMENSION}×${AD_IMAGE_MAX_DIMENSION} پیکسل باشد (این تصویر ${width}×${height} است)`,
    )
  }
  if (options.minWidth && width < options.minWidth) {
    throw new AdImageError(
      `عرض تصویر باید حداقل ${options.minWidth} پیکسل باشد (این تصویر ${width} پیکسل است)`,
    )
  }

  return { width, height }
}
