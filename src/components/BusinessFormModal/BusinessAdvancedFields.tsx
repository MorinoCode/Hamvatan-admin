import AdvancedSection from '@/components/AdvancedSection/AdvancedSection'
import FormField from '@/components/FormField/FormField'
import type { FieldErrors } from '@/types'

interface BusinessAdvancedFieldsProps {
  defaultOpen: boolean
  slug: string
  websiteUrl: string
  logoUrl: string
  address: string
  openingHours: string
  mapsUrl: string
  instagramUrl: string
  telegramUrl: string
  fieldErrors: FieldErrors
  onSlugChange: (value: string) => void
  onWebsiteChange: (value: string) => void
  onLogoUrlChange: (value: string) => void
  onAddressChange: (value: string) => void
  onOpeningHoursChange: (value: string) => void
  onMapsUrlChange: (value: string) => void
  onInstagramUrlChange: (value: string) => void
  onTelegramUrlChange: (value: string) => void
}

export default function BusinessAdvancedFields({
  defaultOpen,
  slug,
  websiteUrl,
  logoUrl,
  address,
  openingHours,
  mapsUrl,
  instagramUrl,
  telegramUrl,
  fieldErrors,
  onSlugChange,
  onWebsiteChange,
  onLogoUrlChange,
  onAddressChange,
  onOpeningHoursChange,
  onMapsUrlChange,
  onInstagramUrlChange,
  onTelegramUrlChange,
}: BusinessAdvancedFieldsProps) {
  return (
    <div className="form-grid--full">
      <AdvancedSection defaultOpen={defaultOpen}>
        <FormField
          id="business-slug"
          label="نشانی صفحه (به انگلیسی)"
          value={slug}
          onChange={(event) => onSlugChange(event.target.value.toLowerCase())}
          error={fieldErrors.slug}
          dir="ltr"
          maxLength={120}
          placeholder="auto-generated-from-name"
          hint="از روی نام خودکار ساخته می‌شود و قابل ویرایش است؛ باید یکتا باشد. اگر خالی بماند، خودکار ساخته می‌شود."
        />

        <div className="form-grid--full">
          <FormField
            id="business-website"
            label="نشانی وب‌سایت"
            value={websiteUrl}
            onChange={(event) => onWebsiteChange(event.target.value)}
            error={fieldErrors.websiteUrl}
            dir="ltr"
            maxLength={2048}
            placeholder="https://business.se"
            hint="در پروفایل عمومی به‌صورت پیوند به وب‌سایت شما نمایش داده می‌شود."
          />
        </div>

        <div className="form-grid--full">
          <FormField
            id="business-logo"
            label="یا نشانی لوگو"
            value={logoUrl}
            onChange={(event) => onLogoUrlChange(event.target.value)}
            error={fieldErrors.logoUrl}
            dir="ltr"
            placeholder="https://cdn.example.se/logo.png"
            hint="آپلود فایل همین مقدار را پر می‌کند؛ نشانی بیرونی هم مجاز است."
          />
        </div>

        <FormField
          id="business-address"
          label="آدرس"
          value={address}
          onChange={(event) => onAddressChange(event.target.value)}
          error={fieldErrors.address}
          maxLength={240}
        />

        <FormField
          id="business-hours"
          label="ساعات کاری"
          value={openingHours}
          onChange={(event) => onOpeningHoursChange(event.target.value)}
          error={fieldErrors.openingHours}
          maxLength={240}
        />

        <FormField
          id="business-maps"
          label="لینک Google Maps"
          value={mapsUrl}
          onChange={(event) => onMapsUrlChange(event.target.value)}
          error={fieldErrors.mapsUrl}
          dir="ltr"
          maxLength={2048}
          placeholder="https://maps.google.com/..."
        />

        <FormField
          id="business-instagram"
          label="لینک اینستاگرام"
          value={instagramUrl}
          onChange={(event) => onInstagramUrlChange(event.target.value)}
          error={fieldErrors.instagramUrl}
          dir="ltr"
          maxLength={500}
          placeholder="https://instagram.com/..."
        />

        <FormField
          id="business-telegram"
          label="لینک تلگرام"
          value={telegramUrl}
          onChange={(event) => onTelegramUrlChange(event.target.value)}
          error={fieldErrors.telegramUrl}
          dir="ltr"
          maxLength={500}
          placeholder="https://t.me/..."
        />
      </AdvancedSection>
    </div>
  )
}
