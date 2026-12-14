import './CampaignFormModal.css'
import { useState, type FormEvent } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import { CAMPAIGN_FIELD_LABELS } from '@/lib/fieldLabels'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import { CAMPAIGN_STATUS_OPTIONS } from '@/constants/ads'
import { useCreateCampaign, useUpdateCampaign } from '@/hooks/useCampaigns'
import { ApiError } from '@/services/apiClient'
import type { AdminAdvertiser, AdminCampaign, CampaignStatus, FieldErrors } from '@/types'
import {
  daysFromNowDateTimeInputValue,
  fromDateTimeInputValue,
  toDateTimeInputValue,
  todayDateTimeInputValue,
} from '@/utils/format'

interface CampaignFormModalProps {
  open: boolean
  campaign: AdminCampaign | null
  advertisers: AdminAdvertiser[]
  defaultAdvertiserId?: string
  onClose: () => void
}

export default function CampaignFormModal({ open, ...rest }: CampaignFormModalProps) {
  if (!open) return null
  return <CampaignForm {...rest} />
}

function CampaignForm({
  campaign,
  advertisers,
  defaultAdvertiserId,
  onClose,
}: Omit<CampaignFormModalProps, 'open'>) {
  const createCampaign = useCreateCampaign()
  const updateCampaign = useUpdateCampaign()

  const [advertiserId, setAdvertiserId] = useState(
    campaign?.advertiserId ?? defaultAdvertiserId ?? advertisers[0]?.id ?? '',
  )
  const [name, setName] = useState(campaign?.name ?? '')
  const [status, setStatus] = useState<CampaignStatus>(campaign?.status ?? 'draft')
  const [startsAt, setStartsAt] = useState(
    campaign ? toDateTimeInputValue(campaign.startsAt) : todayDateTimeInputValue(),
  )
  const [endsAt, setEndsAt] = useState(
    campaign ? toDateTimeInputValue(campaign.endsAt) : daysFromNowDateTimeInputValue(30),
  )
  const [budgetTotal, setBudgetTotal] = useState(
    campaign?.budgetTotal === null || campaign?.budgetTotal === undefined ? '' : String(campaign.budgetTotal),
  )
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const isEditing = Boolean(campaign)
  const pending = createCampaign.isPending || updateCampaign.isPending
  const error = createCampaign.error ?? updateCampaign.error

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextErrors: FieldErrors = {}
    if (!advertiserId) nextErrors.advertiserId = 'آگهی‌دهنده را انتخاب کنید'
    if (!name.trim()) nextErrors.name = 'نام کمپین را وارد کنید'
    if (!startsAt) nextErrors.startsAt = 'زمان شروع را انتخاب کنید'
    if (!endsAt) nextErrors.endsAt = 'زمان پایان را انتخاب کنید'
    if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
      nextErrors.endsAt = 'پایان باید بعد از شروع باشد'
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    const payload = {
      advertiserId,
      name: name.trim(),
      status,
      startsAt: fromDateTimeInputValue(startsAt),
      endsAt: fromDateTimeInputValue(endsAt),
      budgetTotal: budgetTotal.trim() ? Number(budgetTotal) : null,
    }

    const onSuccess = () => onClose()
    const onError = (mutationError: unknown) => {
      setFieldErrors((mutationError as ApiError)?.fields ?? {})
    }

    if (campaign) {
      updateCampaign.mutate(
        {
          id: campaign.id,
          payload: {
            name: payload.name,
            status: payload.status,
            startsAt: payload.startsAt,
            endsAt: payload.endsAt,
            budgetTotal: payload.budgetTotal,
            version: campaign.version,
          },
        },
        { onSuccess, onError },
      )
    } else {
      createCampaign.mutate(payload, { onSuccess, onError })
    }
  }

  return (
    <Modal
      open
      title={isEditing ? 'ویرایش کمپین' : 'کمپین جدید'}
      description="وضعیت و بازه کمپین تعیین می‌کند آگهی‌های آن روی سایت دیده شوند یا نه."
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" form="campaign-form" className="btn btn--primary" disabled={pending}>
            {pending ? 'در حال ذخیره…' : 'ذخیره'}
          </button>
        </>
      }
    >
      <form id="campaign-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-grid--full">
          <FormAlert
            fields={fieldErrors}
            fieldLabels={CAMPAIGN_FIELD_LABELS}
            shown={['advertiserId', 'name', 'budgetTotal', 'startsAt', 'endsAt']}
          >
            {error?.message}
          </FormAlert>
        </div>

        <SelectField
          id="campaign-advertiser"
          label="آگهی‌دهنده"
          value={advertiserId}
          onChange={(event) => setAdvertiserId(event.target.value)}
          options={advertisers.map((item) => ({ value: item.id, label: item.name }))}
          placeholder="انتخاب آگهی‌دهنده"
          error={fieldErrors.advertiserId}
          disabled={isEditing}
          required
        />

        <FormField
          id="campaign-name"
          label="نام کمپین"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldErrors.name}
          required
          placeholder="مثلاً کمپین پاییز"
        />

        <SelectField
          id="campaign-status"
          label="وضعیت"
          value={status}
          onChange={(event) => setStatus(event.target.value as CampaignStatus)}
          options={CAMPAIGN_STATUS_OPTIONS}
          required
        />

        <FormField
          id="campaign-budget"
          label="مبلغ قرارداد (کرون)"
          type="number"
          value={budgetTotal}
          onChange={(event) => setBudgetTotal(event.target.value)}
          error={fieldErrors.budgetTotal}
          min={0}
          hint="اختیاری؛ همان مبلغ توافق‌شده است و در گزارش درآمد هر جایگاه جمع می‌شود."
        />

        <FormField
          id="campaign-starts"
          label="شروع"
          type="datetime-local"
          value={startsAt}
          onChange={(event) => setStartsAt(event.target.value)}
          error={fieldErrors.startsAt}
          required
          dir="ltr"
        />

        <FormField
          id="campaign-ends"
          label="پایان"
          type="datetime-local"
          value={endsAt}
          onChange={(event) => setEndsAt(event.target.value)}
          error={fieldErrors.endsAt}
          required
          dir="ltr"
        />
      </form>
    </Modal>
  )
}
