import FormAlert from '@/components/FormAlert/FormAlert'
import FormField from '@/components/FormField/FormField'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { LISTING_FIELD_LABELS } from '@/lib/fieldLabels'
import type { AdminListing, FieldErrors } from '@/types'
import { KIND_LABELS, priceLabel, REJECTION_REASONS } from './listingLabels'

interface ListingActionModalsProps {
  approving: AdminListing | null
  rejecting: AdminListing | null
  durationDays: number
  note: string
  reason: string
  localErrors: Record<string, string>
  approvePending: boolean
  rejectPending: boolean
  approveError?: Error | null
  rejectError?: Error | null
  approveErrors: FieldErrors
  rejectErrors: FieldErrors
  onDurationChange: (days: number) => void
  onNoteChange: (value: string) => void
  onReasonChange: (value: string) => void
  onCloseApprove: () => void
  onCloseReject: () => void
  onSubmitApprove: () => void
  onSubmitReject: () => void
}

export default function ListingActionModals({
  approving,
  rejecting,
  durationDays,
  note,
  reason,
  localErrors,
  approvePending,
  rejectPending,
  approveError,
  rejectError,
  approveErrors,
  rejectErrors,
  onDurationChange,
  onNoteChange,
  onReasonChange,
  onCloseApprove,
  onCloseReject,
  onSubmitApprove,
  onSubmitReject,
}: ListingActionModalsProps) {
  return (
    <>
      <Modal
        open={Boolean(approving)}
        title="تأیید و انتشار آگهی"
        onClose={() => (approvePending ? null : onCloseApprove())}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={onCloseApprove}>
              انصراف
            </button>
            <button type="button" className="btn btn--primary" onClick={onSubmitApprove} disabled={approvePending}>
              {approvePending ? 'در حال انتشار…' : 'تأیید و انتشار'}
            </button>
          </>
        }
      >
        {approving && (
          <div className="stack">
            <FormAlert
              fields={approveErrors}
              fieldLabels={LISTING_FIELD_LABELS}
              shown={['durationDays']}
            >
              {approveError?.message}
            </FormAlert>
            <p>
              آگهی <strong>{approving.title}</strong> بلافاصله در سایت منتشر می‌شود و وضعیت آن در
              پروفایل آگهی‌دهنده به‌روزرسانی می‌شود.
            </p>
            {approving.publishedAt && (
              <FormAlert tone="info">
                این آگهی پیش‌تر منتشر شده بود و پس از ویرایش توسط کاربر دوباره برای تأیید ارسال شده است.
              </FormAlert>
            )}
            {approving.description && (
              <div className="listings-preview">
                <div className="listings-preview__meta muted">
                  {KIND_LABELS[approving.kind]} · {approving.categoryLabel}
                  {approving.cityLabel ? ` · ${approving.cityLabel}` : ''} · {priceLabel(approving)}
                </div>
                <p className="listings-preview__body">{approving.description}</p>
              </div>
            )}
            {approving.duplicate && (
              <FormAlert tone="info">
                این فرستنده پیش‌تر آگهی مشابهی ثبت کرده است؛ پیش از تأیید محتوا را مقایسه کنید.
              </FormAlert>
            )}
            <FormField
              id="listing-approve-days"
              label="مدت انتشار (روز)"
              type="number"
              min={1}
              max={90}
              value={String(durationDays)}
              onChange={(event) => onDurationChange(Number(event.target.value))}
              error={localErrors.durationDays ?? approveErrors.durationDays}
              hint="بین ۱ تا ۹۰ روز؛ پس از آن آگهی به‌صورت خودکار منقضی می‌شود."
            />
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(rejecting)}
        title="رد آگهی"
        onClose={() => (rejectPending ? null : onCloseReject())}
        footer={
          <>
            <button type="button" className="btn btn--ghost" onClick={onCloseReject}>
              انصراف
            </button>
            <button type="button" className="btn btn--danger" onClick={onSubmitReject} disabled={rejectPending}>
              {rejectPending ? 'در حال ثبت…' : 'رد آگهی'}
            </button>
          </>
        }
      >
        {rejecting && (
          <div className="stack">
            <FormAlert
              fields={rejectErrors}
              fieldLabels={LISTING_FIELD_LABELS}
              shown={['reason', 'note']}
            >
              {rejectError?.message}
            </FormAlert>
            <p>
              آگهی <strong>{rejecting.title}</strong> منتشر نمی‌شود و دلیل رد برای آگهی‌دهنده ارسال می‌شود.
            </p>
            <SelectField
              id="listing-reject-reason"
              label="دلیل رد"
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              options={REJECTION_REASONS}
              placeholder="انتخاب کنید"
              error={rejectErrors.reason}
            />
            <TextareaField
              id="listing-reject-note"
              label="توضیح برای آگهی‌دهنده"
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              rows={4}
              required
              maxLength={500}
              error={localErrors.note ?? rejectErrors.note}
              hint="الزامی؛ حداکثر ۵۰۰ نویسه."
            />
          </div>
        )}
      </Modal>
    </>
  )
}
