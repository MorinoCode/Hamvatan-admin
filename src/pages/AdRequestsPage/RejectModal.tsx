import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useRejectAdRequest } from '@/hooks/useAdminAdRequests'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminAdRequest } from '@/types'
import { AD_REQUEST_FIELD_LABELS, REJECTION_NOTE_TEMPLATES, REJECTION_REASONS } from './adRequestShared'

interface RejectModalProps {
  item: AdminAdRequest
  onClose: () => void
  onResolved: (id: string, message: string) => void
}

/** مودال رد درخواست: دلیل رد + توضیح برای آگهی‌دهنده (با قالب پیشنهادی). */
export default function RejectModal({ item: rejecting, onClose, onResolved }: RejectModalProps) {
  const rejectRequest = useRejectAdRequest()
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')

  return (
    <Modal
      open
      title="رد درخواست"
      onClose={() => (rejectRequest.isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() =>
              rejectRequest.mutate(
                {
                  id: rejecting.id,
                  note: note || null,
                  reason: reason || undefined,
                  version: rejecting.version,
                },
                {
                  onSuccess: () => {
                    onResolved(rejecting.id, `درخواست «${rejecting.advertiserName}» رد شد.`)
                    onClose()
                  },
                },
              )
            }
            disabled={rejectRequest.isPending}
          >
            {rejectRequest.isPending ? 'در حال ثبت…' : 'رد درخواست'}
          </button>
        </>
      }
    >
      <div className="stack">
        <FormAlert
          fields={fieldErrorsFrom(rejectRequest.error)}
          fieldLabels={AD_REQUEST_FIELD_LABELS}
        >
          {rejectRequest.error?.message}
        </FormAlert>
        <SelectField
          id="reject-reason"
          label="دلیل رد"
          value={reason}
          onChange={(event) => {
            const value = event.target.value
            setReason(value)
            setNote((current) => (current.trim() ? current : (REJECTION_NOTE_TEMPLATES[value] ?? '')))
          }}
          options={REJECTION_REASONS}
          placeholder="انتخاب کنید"
        />
        <TextareaField
          id="reject-note"
          label="توضیح برای آگهی‌دهنده"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
        />
      </div>
    </Modal>
  )
}
