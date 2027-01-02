import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import TextareaField from '@/components/TextareaField/TextareaField'
import type { ContentReport } from '@/types'

interface ResolveReportModalProps {
  report: ContentReport | null
  action: 'remove' | 'dismiss'
  note: string
  localError: string
  noteFieldError?: string
  serverError?: string
  isPending: boolean
  onNoteChange: (value: string) => void
  onClose: () => void
  onSubmit: () => void
}

export default function ResolveReportModal({
  report,
  action,
  note,
  localError,
  noteFieldError,
  serverError,
  isPending,
  onNoteChange,
  onClose,
  onSubmit,
}: ResolveReportModalProps) {
  return (
    <Modal
      open={Boolean(report)}
      title={action === 'remove' ? 'برداشتن محتوا' : 'رد گزارش'}
      onClose={() => (isPending ? null : onClose())}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button
            type="button"
            className={`btn ${action === 'remove' ? 'btn--danger' : 'btn--primary'}`}
            onClick={onSubmit}
            disabled={isPending}
          >
            {isPending
              ? 'در حال ثبت…'
              : action === 'remove'
                ? 'برداشتن محتوا'
                : 'رد گزارش'}
          </button>
        </>
      }
    >
      {report && (
        <div className="stack">
          <FormAlert>{serverError}</FormAlert>

          {action === 'remove' ? (
            <FormAlert tone="info">
              «{report.targetTitle}» از سایت برداشته می‌شود؛ خبر بایگانی و آگهی رد می‌شود،
              ولی ردیف و گزارش برای تاریخچه باقی می‌ماند. اگر آگهی ایمیل تماس داشته باشد،
              دلیل برداشتن برای آگهی‌دهنده ارسال می‌شود.
            </FormAlert>
          ) : (
            <p>
              گزارش «{report.targetTitle}» بدون تغییر محتوا بسته می‌شود. اگر دوباره گزارش
              شود، همان ردیف باز می‌شود.
            </p>
          )}

          <TextareaField
            id="content-report-note"
            label={
              action === 'remove'
                ? 'دلیل برداشتن (برای تاریخچه و آگهی‌دهنده)'
                : 'یادداشت بررسی (اختیاری)'
            }
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            rows={3}
            maxLength={500}
            required={action === 'remove'}
            error={localError || noteFieldError}
            hint="حداکثر ۵۰۰ نویسه؛ در audit ثبت می‌شود."
          />
        </div>
      )}
    </Modal>
  )
}
