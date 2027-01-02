import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import FormField from '@/components/FormField/FormField'
import type { FieldErrors } from '@/types'

interface ClassifiedAdvancedFieldsProps {
  defaultOpen: boolean
  slug: string
  publishedAt: string
  expiresAt: string
  fieldErrors: FieldErrors
  onSlugChange: (value: string) => void
  onPublishedAtChange: (value: string) => void
  onExpiresAtChange: (value: string) => void
}

export default function ClassifiedAdvancedFields({
  defaultOpen,
  slug,
  publishedAt,
  expiresAt,
  fieldErrors,
  onSlugChange,
  onPublishedAtChange,
  onExpiresAtChange,
}: ClassifiedAdvancedFieldsProps) {
  return (
    <div className="form-grid--full">
      <AdvancedSection defaultOpen={defaultOpen}>
        <FormField
          id="classified-slug"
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
          id="classified-published-at"
          label="تاریخ انتشار"
          type="datetime-local"
          value={publishedAt}
          onChange={(event) => onPublishedAtChange(event.target.value)}
          error={fieldErrors.publishedAt}
          hint="خالی بماند و وضعیت «منتشرشده» باشد، همین لحظه ثبت می‌شود."
        />

        <FormField
          id="classified-expires-at"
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
