import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import FormAlert from '@/components/FormAlert/FormAlert'
import { NEWS_FIELD_LABELS } from '@/lib/fieldLabels'
import { checkCreativeImage } from '@/lib/adImageHealth'

describe('FormAlert fields', () => {
  it('پیام کلی و فیلدهای بدون ورودی را با برچسب فارسی نشان می‌دهد', () => {
    render(
      <FormAlert
        fields={{ title: 'عنوان الزامی است', version: 'نسخه قدیمی است', ghost: 'نامعتبر' }}
        fieldLabels={NEWS_FIELD_LABELS}
        shown={['title']}
      >
        ذخیره نشد
      </FormAlert>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('ذخیره نشد')
    // فیلدی که خطایش کنار خود ورودی آمده در خلاصه تکرار نمی‌شود.
    expect(screen.queryByText('عنوان الزامی است')).not.toBeInTheDocument()
    // فیلد بدون ورودی نباید پنهان بماند؛ کلید ناشناخته هم خام نمایش داده می‌شود.
    expect(screen.getByText('نسخه:')).toBeInTheDocument()
    expect(screen.getByText('ghost:')).toBeInTheDocument()
  })

  it('وقتی همهٔ فیلدها کنار ورودی هستند فقط پیام کلی می‌ماند', () => {
    render(
      <FormAlert fields={{ title: 'الزامی' }} shown={['title']}>
        ذخیره نشد
      </FormAlert>,
    )
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByText('الزامی')).not.toBeInTheDocument()
  })

  it('بدون پیام و بدون فیلد چیزی رندر نمی‌کند', () => {
    const { container } = render(<FormAlert fields={{ title: '' }} />)
    expect(container).toBeEmptyDOMElement()
  })
})

describe('checkCreativeImage', () => {
  // قواعد از رجیستری (API جایگاه‌ها) می‌آید؛ اینجا فقط شکل همان داده شبیه‌سازی
  // می‌شود تا ثابت شود هیچ نسبتی در کد پنل hardcode نیست.
  const bannerRule = { aspectRatio: 3, minWidth: 600, minHeight: 200, tolerance: 0.15 }
  const cardRule = { aspectRatio: 16 / 9, minWidth: 480, minHeight: 270, tolerance: 0.15 }
  const banner = (width: number | null, height: number | null, imageUrl: string | null = 'a.jpg') => ({
    type: 'banner',
    imageUrl,
    imageWidth: width,
    imageHeight: height,
  })

  it('تصویر منطبق با قاعدهٔ جایگاه را تأیید می‌کند', () => {
    expect(checkCreativeImage(banner(1200, 400), bannerRule)).toEqual({ ok: true, warnings: [] })
  })

  it('نسبت خارج از تلورانس همان قاعده را هشدار می‌دهد', () => {
    const result = checkCreativeImage(banner(1200, 800), bannerRule)
    expect(result.ok).toBe(false)
    expect(result.warnings.join(' ')).toContain('قاب این جایگاه 3.00:۱')
    expect(result.warnings.join(' ')).toContain('1.50:۱')
  })

  it('تصویر کوچک‌تر از حداقلِ همان قاعده را هشدار می‌دهد', () => {
    const result = checkCreativeImage(banner(500, 200), bannerRule)
    expect(result.warnings.join(' ')).toContain('کوچک است')
    expect(result.warnings.join(' ')).toContain('حداقل این جایگاه 600×200')
  })

  it('همان تصویر با قاعدهٔ کارت ۱۶:۹ می‌گذرد و با قاعدهٔ بنر رد می‌شود', () => {
    const cardImage = { type: 'sponsored-card', imageUrl: 'a.jpg', imageWidth: 800, imageHeight: 450 }
    expect(checkCreativeImage(cardImage, cardRule)).toEqual({ ok: true, warnings: [] })
    expect(checkCreativeImage(cardImage, bannerRule).ok).toBe(false)
  })

  it('بدون قاعدهٔ جایگاه، به‌جای حدس‌زدن هشدار fail-closed می‌دهد', () => {
    const result = checkCreativeImage(banner(1200, 400))
    expect(result.ok).toBe(false)
    expect(result.warnings[0]).toContain('قواعد تصویر این جایگاه بارگذاری نشده')
  })

  it('بنر بدون تصویر و بدون ابعاد ثبت‌شده را هشدار می‌دهد', () => {
    expect(checkCreativeImage(banner(0, 0, null), bannerRule).warnings[0]).toContain('تصویر ندارد')
    expect(checkCreativeImage(banner(null, null), bannerRule).warnings[0]).toContain(
      'ابعاد تصویر ثبت نشده',
    )
  })

  it('قالب متنی بدون تصویر هشدار نمی‌گیرد', () => {
    const result = checkCreativeImage(
      { type: 'text-link', imageUrl: null, imageWidth: null, imageHeight: null },
      bannerRule,
    )
    expect(result).toEqual({ ok: true, warnings: [] })
  })
})
