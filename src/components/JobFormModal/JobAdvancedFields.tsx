import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import FormField from '@/components/FormField/FormField'
import type { FieldErrors } from '@/types'

interface JobAdvancedFieldsProps {
  defaultOpen: boolean
  slug: string
  salaryCurrency: string
  publishedAt: string
  expiresAt: string
  fieldErrors: FieldErrors
  onSlugChange: (value: string) => void
  onSalaryCurrencyChange: (value: string) => void
  onPublishedAtChange: (value: string) => void
  onExpiresAtChange: (value: string) => void
}

export default function JobAdvancedFields({
  defaultOpen,
  slug,
  salaryCurrency,
  publishedAt,
  expiresAt,
  fieldErrors,
  onSlugChange,
  onSalaryCurrencyChange,
  onPublishedAtChange,
  onExpiresAtChange,
}: JobAdvancedFieldsProps) {
  return (
    <div className="form-grid--full">
      <AdvancedSection defaultOpen={defaultOpen}>
        <FormField
          id="job-slug"
          label="نشانی صفحه (به انگلیسی)"
          value={slug}
          onChange={(event) => onSlugChange(event.target.value.toLowerCase())}
          error={fieldErrors.slug}
          dir="ltr"
          maxLength={120}
          placeholder="auto-generated"
          hint="اگر خالی بماند، از روی عنوان خودکار ساخته می‌شود؛ باید یکتا باشد."
        />

        <FormField
          id="job-salary-currency"
          label="ارز"
          value={salaryCurrency}
          onChange={(event) => onSalaryCurrencyChange(event.target.value.toUpperCase())}
          error={fieldErrors.salaryCurrency}
          dir="ltr"
          maxLength={3}
          hint="مثل SEK."
        />

        <FormField
          id="job-published-at"
          label="تاریخ انتشار"
          type="datetime-local"
          value={publishedAt}
          onChange={(event) => onPublishedAtChange(event.target.value)}
          error={fieldErrors.publishedAt}
          hint="خالی بماند و وضعیت «منتشرشده» باشد، همین لحظه ثبت می‌شود."
        />

        <FormField
          id="job-expires-at"
          label="تاریخ انقضا"
          type="datetime-local"
          value={expiresAt}
          onChange={(event) => onExpiresAtChange(event.target.value)}
          error={fieldErrors.expiresAt}
          hint="خالی بماند، آگهی بدون انقضا می‌ماند."
        />
      </AdvancedSection>
    </div>
  )
}
