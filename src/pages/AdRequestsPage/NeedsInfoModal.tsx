import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useNeedsInfoAdRequest } from '@/hooks/useAdminAdRequests'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminAdRequest } from '@/types'
import { AD_REQUEST_FIELD_LABELS } from './adRequestShared'

interface NeedsInfoModalProps {
  item: AdminAdRequest
  onClose: () => void
  onResolved: (id: string, message: string) => void
}

/** مودال «درخواست اطلاعات بیشتر» از آگهی‌دهنده. */
export default function NeedsInfoModal({ item: needsInfo, onClose, onResolved }: NeedsInfoModalProps) {
  const needsInfoRequest = useNeedsInfoAdRequest()
  const [note, setNote] = useState('')

  return (
    <Modal
      open
      title="درخواست اطلاعات بیشتر"
      onClose={() => (needsInfoRequest.isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              needsInfoRequest.mutate(
                { id: needsInfo.id, note, version: needsInfo.version },
                {
                  onSuccess: () => {
                    onResolved(needsInfo.id, `برای درخواست «${needsInfo.advertiserName}» اطلاعات بیشتری خواسته شد.`)
                    onClose()
                  },
                },
              )
            }
            disabled={needsInfoRequest.isPending || !note.trim()}
          >
            ارسال به آگهی‌دهنده
          </button>
        </>
      }
    >
      <div className="stack">
        <FormAlert
          fields={fieldErrorsFrom(needsInfoRequest.error)}
          fieldLabels={AD_REQUEST_FIELD_LABELS}
        >
          {needsInfoRequest.error?.message}
        </FormAlert>
        <p className="muted">این پیام در لینک وضعیت آگهی‌دهنده دیده می‌شود و در صف اعلان ثبت می‌شود.</p>
        <TextareaField
          id="needs-info-note"
          label="چه اطلاعاتی لازم است؟"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
        />
      </div>
    </Modal>
  )
}
