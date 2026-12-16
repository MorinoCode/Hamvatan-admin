import { useState } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import SelectField from '@/components/SelectField/SelectField'
import TextareaField from '@/components/TextareaField/TextareaField'
import {
  useAdRequestAssignees,
  useAssignAdRequestFairly,
  useUpdateAdRequestMeta,
} from '@/hooks/useAdminAdRequests'
import { fieldErrorsFrom } from '@/services/adminService'
import type { AdminAdRequest } from '@/types'
import { formatNumber } from '@/utils/format'
import { AD_REQUEST_FIELD_LABELS } from './adRequestShared'

interface MetaModalProps {
  item: AdminAdRequest
  onClose: () => void
}

/** مودال واگذاری و یادداشت داخلی (با گزینهٔ «واگذاری عادلانه»). */
export default function MetaModal({ item: meta, onClose }: MetaModalProps) {
  const assignees = useAdRequestAssignees()
  const updateMeta = useUpdateAdRequestMeta()
  const fairAssign = useAssignAdRequestFairly()
  const [assignedTo, setAssignedTo] = useState(meta.assignedTo ?? '')
  const [internalNote, setInternalNote] = useState(meta.internalNote)

  return (
    <Modal
      open
      title="واگذاری و یادداشت داخلی"
      onClose={() => (updateMeta.isPending || fairAssign.isPending ? null : onClose())}
      footer={
        <>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() =>
              fairAssign.mutate(
                { id: meta.id, payload: { version: meta.version } },
                { onSuccess: onClose },
              )
            }
            disabled={updateMeta.isPending || fairAssign.isPending}
          >
            {fairAssign.isPending ? 'در حال انتخاب مسئول…' : 'واگذاری عادلانه'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() =>
              updateMeta.mutate(
                {
                  id: meta.id,
                  payload: { assignedTo: assignedTo || null, internalNote, version: meta.version },
                },
                { onSuccess: onClose },
              )
            }
            disabled={updateMeta.isPending || fairAssign.isPending}
          >
            ذخیره
          </button>
        </>
      }
    >
      <div className="stack">
        <FormAlert
          fields={fieldErrorsFrom(updateMeta.error)}
          fieldLabels={AD_REQUEST_FIELD_LABELS}
        >
          {updateMeta.error?.message}
        </FormAlert>
        <FormAlert
          fields={fieldErrorsFrom(fairAssign.error)}
          fieldLabels={AD_REQUEST_FIELD_LABELS}
        >
          {fairAssign.error?.message}
        </FormAlert>
        <SelectField
          id="meta-assignee"
          label="مسئول بررسی"
          value={assignedTo}
          onChange={(event) => setAssignedTo(event.target.value)}
          options={(assignees.data?.items ?? []).map((member) => ({
            value: member.id,
            label: `${member.displayName} — ${formatNumber(member.openAssigned)}/${formatNumber(member.capacity)}${
              member.atCapacity ? ' (ظرفیت پر)' : ''
            }`,
          }))}
          placeholder="بدون مسئول"
          hint={
            assignees.data
              ? `ظرفیت هر عضو ${formatNumber(assignees.data.capacity)} درخواست باز است؛ «واگذاری عادلانه» کم‌بارترین عضو با ظرفیت خالی را انتخاب می‌کند.`
              : undefined
          }
        />
        <TextareaField
          id="meta-internal-note"
          label="یادداشت داخلی (برای آگهی‌دهنده دیده نمی‌شود)"
          value={internalNote}
          onChange={(event) => setInternalNote(event.target.value)}
          rows={3}
        />
      </div>
    </Modal>
  )
}
