import './AdvertiserFormModal.css'
import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { ADVERTISER_FIELD_LABELS } from '@/lib/fieldLabels'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import { useCreateAdvertiser, useUpdateAdvertiser } from '@/hooks/useAdvertisers'
import { ApiError } from '@/services/apiClient'
import type { AdminAdvertiser, FieldErrors } from '@/types'

interface AdvertiserFormModalProps {
  open: boolean
  advertiser: AdminAdvertiser | null
  onClose: () => void
}

/**
 * محتوای فرم فقط وقتی باز است سوار می‌شود، پس مقدار اولیه‌ی هر فیلد از props
 * گرفته می‌شود و هیچ اثر همگام‌سازی لازم نیست (باز کردن دوباره = فرم تازه).
 */
export default function AdvertiserFormModal({ open, ...rest }: AdvertiserFormModalProps) {
  if (!open) return null
  return <AdvertiserForm {...rest} />
}

function AdvertiserForm({ advertiser, onClose }: Omit<AdvertiserFormModalProps, 'open'>) {
  const createAdvertiser = useCreateAdvertiser()
  const updateAdvertiser = useUpdateAdvertiser()

  const [name, setName] = useState(advertiser?.name ?? '')
  const [contactEmail, setContactEmail] = useState(advertiser?.contactEmail ?? '')
  const [websiteUrl, setWebsiteUrl] = useState(advertiser?.websiteUrl ?? '')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const isEditing = Boolean(advertiser)
  const pending = createAdvertiser.isPending || updateAdvertiser.isPending
  const error = createAdvertiser.error ?? updateAdvertiser.error

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!name.trim()) {
      setFieldErrors({ name: 'نام آگهی‌دهنده را وارد کنید' })
      return
    }

    const payload = {
      name: name.trim(),
      contactEmail: contactEmail.trim() || null,
      websiteUrl: websiteUrl.trim() || null,
    }

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (advertiser) {
      updateAdvertiser.mutate({ id: advertiser.id, payload }, { onSuccess, onError })
    } else {
      createAdvertiser.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      title={isEditing ? 'ویرایش آگهی‌دهنده' : 'آگهی‌دهنده جدید'}
      description="آگهی‌دهنده صاحب کمپین و آگهی‌هاست؛ گزارش نمایش و کلیک هم به همین حساب می‌رسد."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="advertiser-form" className="btn btn--primary" disabled={pending}>
            {pending ? 'در حال ذخیره…' : 'ذخیره'}
          </button>
        </>
      }
    >
      <form id="advertiser-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={ADVERTISER_FIELD_LABELS}
            shown={['name', 'contactEmail', 'websiteUrl']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <FormField
          id="advertiser-name"
          label="نام آگهی‌دهنده"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
          required
          placeholder="مثلاً شرکت ساختمانی نورد"
        />

        <FormField
          id="advertiser-email"
          label="ایمیل تماس"
          type="email"
          value={contactEmail}
          onChange={(event) => setContactEmail(event.target.value)}
          error={fieldErrors.contactEmail}
          dir="ltr"
          placeholder="contact@example.se"
        />

        <FormField
          id="advertiser-website"
          label="وب‌سایت"
          value={websiteUrl}
          onChange={(event) => setWebsiteUrl(event.target.value)}
          error={fieldErrors.websiteUrl}
          dir="ltr"
          placeholder="https://example.se"
          hint="با http:// یا https:// شروع شود."
        />
      </form>
    </Modal>
  )
}
