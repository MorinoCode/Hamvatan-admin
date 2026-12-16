import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import { useBulkAdRequests } from '@/hooks/useAdminAdRequests'
import { fieldErrorsFrom } from '@/services/adminService'
import { AD_REQUEST_FIELD_LABELS, REJECTION_REASONS } from './adRequestShared'

interface BulkModalProps {
  ids: string[]
  onClose: () => void
  /** بعد از اجرای موفق: انتخاب ردیف‌ها پاک می‌شود */
  onDone: () => void
}

/** مودال اقدام گروهی روی ردیف‌های انتخاب‌شده (تأیید، درخواست اطلاعات یا رد). */
export default function BulkModal({ ids, onClose, onDone }: BulkModalProps) {
  const bulk = useBulkAdRequests()
  const [bulkAction, setBulkAction] = useState<'approve' | 'reject' | 'needs_info'>('approve')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')

  const submitBulk = () => {
    bulk.mutate(
      {
        ids,
        action: bulkAction,
        note: note || undefined,
        reason: reason || undefined,
      },
      {
        onSuccess: () => {
          onClose()
          onDone()
        },
      },
    )
  }

  return (
    <Modal
      open
      title="اقدام گروهی"
      onClose={() => (bulk.isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="button" className="btn btn--primary" onClick={submitBulk} disabled={bulk.isPending}>
            {bulk.isPending ? 'در حال اجرا…' : 'اجرا'}
          </button>
        </>
      }
    >
      <div className="stack">
        <FormAlert fields={fieldErrorsFrom(bulk.error)} fieldLabels={AD_REQUEST_FIELD_LABELS}>
          {bulk.error?.message}
        </FormAlert>
        <SelectField
          id="bulk-action"
          label="اقدام"
          value={bulkAction}
          onChange={(event) => setBulkAction(event.target.value as typeof bulkAction)}
          options={[
            { value: 'approve', label: 'تأیید و انتشار' },
            { value: 'needs_info', label: 'درخواست اطلاعات' },
            { value: 'reject', label: 'رد' },
          ]}
        />
        {bulkAction === 'reject' && (
          <SelectField
            id="bulk-reason"
            label="دلیل رد"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            options={REJECTION_REASONS}
            placeholder="انتخاب کنید"
          />
        )}
        {bulkAction !== 'approve' && (
          <TextareaField
            id="bulk-note"
            label="توضیح"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
          />
        )}
        {bulkAction === 'approve' && (
          <p className="muted">
            مواردی که جایگاهشان پر است یا قالبشان سازگار نیست رد می‌شوند و در نتیجه گزارش می‌شوند.
          </p>
        )}
      </div>
    </Modal>
  )
}
