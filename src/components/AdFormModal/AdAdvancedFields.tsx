import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import FormField from '@/components/FormField/FormField'
import TextareaField from '@/components/TextareaField/TextareaField'
import type { FieldErrors } from '@/types'

interface AdAdvancedFieldsProps {
  defaultOpen: boolean
  showImage: boolean
  description: string
  priority: string
  sponsor: string
  ctaLabel: string
  imageUrl: string
  imageWidth: string
  imageHeight: string
  isActive: boolean
  fieldErrors: FieldErrors
  onDescriptionChange: (value: string) => void
  onPriorityChange: (value: string) => void
  onSponsorChange: (value: string) => void
  onCtaLabelChange: (value: string) => void
  onImageUrlChange: (value: string) => void
  onImageWidthChange: (value: string) => void
  onImageHeightChange: (value: string) => void
  onIsActiveChange: (value: boolean) => void
}

export default function AdAdvancedFields({
  defaultOpen,
  showImage,
  description,
  priority,
  sponsor,
  ctaLabel,
  imageUrl,
  imageWidth,
  imageHeight,
  isActive,
  fieldErrors,
  onDescriptionChange,
  onPriorityChange,
  onSponsorChange,
  onCtaLabelChange,
  onImageUrlChange,
  onImageWidthChange,
  onImageHeightChange,
  onIsActiveChange,
}: AdAdvancedFieldsProps) {
  return (
    <div className="form-grid--full">
      <AdvancedSection defaultOpen={defaultOpen}>
        <div className="form-grid--full">
          <TextareaField
            id="ad-description"
            label="توضیح کوتاه"
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            error={fieldErrors.description}
            maxLength={600}
          />
        </div>

        <FormField
          id="ad-priority"
          label="اولویت"
          type="number"
          value={priority}
          onChange={(event) => onPriorityChange(event.target.value)}
          error={fieldErrors.priority}
        />

        <FormField
          id="ad-sponsor"
          label="نام نمایشی اسپانسر"
          value={sponsor}
          onChange={(event) => onSponsorChange(event.target.value)}
          error={fieldErrors.sponsor}
          maxLength={120}
        />

        <FormField
          id="ad-cta"
          label="متن دکمه"
          value={ctaLabel}
          onChange={(event) => onCtaLabelChange(event.target.value)}
          error={fieldErrors.ctaLabel}
          maxLength={40}
          placeholder="اطلاعات بیشتر"
        />

        {showImage && (
          <>
            <div className="form-grid--full">
              <FormField
                id="ad-image"
                label="یا نشانی تصویر"
                value={imageUrl}
                onChange={(event) => onImageUrlChange(event.target.value)}
                error={fieldErrors.imageUrl}
                dir="ltr"
                placeholder="https://cdn.example.se/banner.jpg"
              />
            </div>

            <FormField
              id="ad-image-width"
              label="عرض تصویر (px)"
              type="number"
              value={imageWidth}
              onChange={(event) => onImageWidthChange(event.target.value)}
              error={fieldErrors.imageWidth}
              min={1}
            />

            <FormField
              id="ad-image-height"
              label="ارتفاع تصویر (px)"
              type="number"
              value={imageHeight}
              onChange={(event) => onImageHeightChange(event.target.value)}
              error={fieldErrors.imageHeight}
              min={1}
            />
          </>
        )}

        <div className="field form-grid--full">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => onIsActiveChange(event.target.checked)}
            />
            <span>تبلیغ فعال باشد</span>
          </label>
        </div>
      </AdvancedSection>
    </div>
  )
}
