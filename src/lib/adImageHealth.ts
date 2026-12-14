import type { PlacementImageRule } from '@/types'

// پیش‌بررسی تصویر آگهی پیش از تأیید.
//
// قواعد (نسبت، حداقل ابعاد، اختلاف مجاز) اینجا تعریف نمی‌شوند: تنها منبع،
// ردیف‌های `ad_placement_image_rules` در دیتابیس است که از API جایگاه‌ها
// (`imageRules`) می‌آید و سرور هم در تأیید درخواست و ساخت/ذخیرهٔ آگهی همان را
// اعمال می‌کند. این تابع فقط همان قاعده را به زبان اپراتور ترجمه می‌کند؛ اگر
// قاعده نرسیده باشد، به‌جای حدس‌زدن هشدار می‌دهد (سرور هم fail-closed است).
//
// قالب‌های تصویردار: بنر و کارت هم‌شکل محتوا؛ لینک متنی تصویر ندارد.

const IMAGE_CREATIVE_TYPES = new Set(['banner', 'sponsored-card'])

export interface ImageHealth {
  ok: boolean
  warnings: string[]
}

export function checkCreativeImage(
  input: {
    type: string | null | undefined
    imageUrl: string | null | undefined
    imageWidth: number | null | undefined
    imageHeight: number | null | undefined
  },
  rule?: PlacementImageRule | null,
): ImageHealth {
  if (!input.type || !IMAGE_CREATIVE_TYPES.has(input.type)) return { ok: true, warnings: [] }

  if (!input.imageUrl) {
    return { ok: false, warnings: ['این آگهی تصویر ندارد؛ روی سایت در قاب خالی دیده می‌شود.'] }
  }

  const width = Number(input.imageWidth ?? 0)
  const height = Number(input.imageHeight ?? 0)
  if (!width || !height) {
    return { ok: false, warnings: ['ابعاد تصویر ثبت نشده است؛ نسبت درست در سایت تضمین نمی‌شود.'] }
  }

  if (!rule) {
    return {
      ok: false,
      warnings: [
        'قواعد تصویر این جایگاه بارگذاری نشده است؛ تا ثبت قاعده در دیتابیس، سرور تأیید این تصویر را رد می‌کند.',
      ],
    }
  }

  const warnings: string[] = []
  if (width < rule.minWidth || height < rule.minHeight) {
    warnings.push(
      `تصویر کوچک است (${width}×${height})؛ حداقل این جایگاه ${rule.minWidth}×${rule.minHeight} است.`,
    )
  }

  const ratio = width / height
  if (Math.abs(ratio - rule.aspectRatio) / rule.aspectRatio > rule.tolerance) {
    warnings.push(
      `نسبت تصویر ${ratio.toFixed(2)}:۱ است؛ قاب این جایگاه ${rule.aspectRatio.toFixed(2)}:۱ است (اختلاف مجاز ${Math.round(rule.tolerance * 100)}٪) و تصویر بریده یا کشیده می‌شود.`,
    )
  }

  return { ok: warnings.length === 0, warnings }
}
