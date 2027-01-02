import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import FormField from '@/components/FormField/FormField'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import type { AdminNewsOptions, FieldErrors } from '@/types'

interface NewsAdvancedFieldsProps {
  defaultOpen: boolean
  slug: string
  sourceSlug: string
  readingTime: string
  sourceUrl: string
  imageAlt: string
  hasCoverImage: boolean
  titleSv: string
  excerptSv: string
  bodySv: string
  publishedAt: string
  swedishIncomplete: boolean
  sources: AdminNewsOptions['sources']
  fieldErrors: FieldErrors
  onChange: {
    slug: (value: string) => void
    sourceSlug: (value: string) => void
    readingTime: (value: string) => void
    sourceUrl: (value: string) => void
    imageAlt: (value: string) => void
    titleSv: (value: string) => void
    excerptSv: (value: string) => void
    bodySv: (value: string) => void
    publishedAt: (value: string) => void
  }
}

export default function NewsAdvancedFields({
  defaultOpen,
  slug,
  sourceSlug,
  readingTime,
  sourceUrl,
  imageAlt,
  hasCoverImage,
  titleSv,
  excerptSv,
  bodySv,
  publishedAt,
  swedishIncomplete,
  sources,
  fieldErrors,
  onChange,
}: NewsAdvancedFieldsProps) {
  return (
    <div className="form-grid--full">
      <AdvancedSection defaultOpen={defaultOpen}>
        <FormField
          id="news-slug"
          label="نشانی صفحه (به انگلیسی)"
          value={slug}
          onChange={(event) => onChange.slug(event.target.value.toLowerCase())}
          error={fieldErrors.slug}
          dir="ltr"
          maxLength={120}
          placeholder="auto-generated"
          hint="اگر خالی بماند، از روی عنوان خودکار ساخته می‌شود؛ باید یکتا باشد."
        />

        <SelectField
          id="news-source"
          label="منبع"
          value={sourceSlug}
          onChange={(event) => onChange.sourceSlug(event.target.value)}
          options={sources.map((source) => ({ value: source.slug, label: source.label }))}
          placeholder="بدون منبع"
          error={fieldErrors.sourceSlug}
          hint="نام منبع در کارت و پایین خبر نمایش داده می‌شود."
        />

        <FormField
          id="news-reading-time"
          label="زمان مطالعه (دقیقه)"
          type="number"
          value={readingTime}
          onChange={(event) => onChange.readingTime(event.target.value)}
          error={fieldErrors.readingTime}
          min={1}
          max={120}
          dir="ltr"
          hint="خالی بماند، نمایش داده نمی‌شود."
        />

        <div className="form-grid--full">
          <FormField
            id="news-source-url"
            label="نشانی خبر اصلی"
            value={sourceUrl}
            onChange={(event) => onChange.sourceUrl(event.target.value)}
            error={fieldErrors.sourceUrl}
            dir="ltr"
            maxLength={2048}
            placeholder="https://example.se/news"
          />
        </div>

        <div className="form-grid--full">
          <FormField
            id="news-image-alt"
            label="توضیح تصویر"
            value={imageAlt}
            onChange={(event) => onChange.imageAlt(event.target.value)}
            error={fieldErrors.imageAlt}
            maxLength={200}
            required={hasCoverImage}
            hint="تصویر را برای کسی توصیف کنید که آن را نمی‌بیند: «صف متقاضیان در ادارهٔ مهاجرت». نه تکرار عنوان و نه فهرست کلیدواژه. با داشتن تصویر، نوشتن این توضیح الزامی است و اگر تصویر حذف شود پاک می‌شود."
          />
        </div>

        <div className="form-grid--full">
          <FormField
            id="news-title-sv"
            label="عنوان سوئدی (اختیاری)"
            value={titleSv}
            onChange={(event) => onChange.titleSv(event.target.value)}
            error={fieldErrors.titleSv}
            dir="ltr"
            maxLength={200}
            placeholder="Rubrik på svenska"
            hint="اختیاری. نسخهٔ سوئدی خبر فقط وقتی ساخته می‌شود که عنوان، خلاصه و متن سوئدی هر سه پر باشند."
          />
        </div>

        <div className="form-grid--full">
          <TextareaField
            id="news-excerpt-sv"
            label="خلاصهٔ سوئدی (اختیاری)"
            value={excerptSv}
            onChange={(event) => onChange.excerptSv(event.target.value)}
            error={fieldErrors.excerptSv}
            rows={3}
            maxLength={500}
            dir="ltr"
            hint="خلاصهٔ کوتاه نسخهٔ سوئدی؛ بدون آن هیچ نسخهٔ سوئدی ساخته نمی‌شود، حتی اگر عنوان و متن سوئدی پر باشند."
          />
        </div>

        <div className="form-grid--full">
          <TextareaField
            id="news-body-sv"
            label="متن خبر سوئدی (اختیاری)"
            value={bodySv}
            onChange={(event) => onChange.bodySv(event.target.value)}
            error={fieldErrors.bodySv}
            rows={14}
            maxLength={20000}
            dir="ltr"
            hint="ترجمهٔ کامل متن به سوئدی، با یک خط خالی بین پاراگراف‌ها. نسخهٔ سوئدی فقط با این متن ساخته می‌شود."
          />
        </div>

        {swedishIncomplete && (
          <div className="form-grid--full">
            <p className="field__hint">
              نسخهٔ سوئدی نیمه‌کاره است: تا عنوان، خلاصه و متن سوئدی هر سه پر نشوند، خبر در
              سایت فقط فارسی می‌ماند و نسخهٔ سوئدی ندارد.
            </p>
          </div>
        )}

        <FormField
          id="news-published-at"
          label="تاریخ انتشار"
          type="datetime-local"
          value={publishedAt}
          onChange={(event) => onChange.publishedAt(event.target.value)}
          error={fieldErrors.publishedAt}
          hint="خالی بماند و وضعیت «منتشرشده» باشد، همین لحظه ثبت می‌شود."
        />
      </AdvancedSection>
    </div>
  )
}
