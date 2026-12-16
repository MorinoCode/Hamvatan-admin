import type { ReactNode } from 'react'
import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  /** متن پیام تأیید (معمولاً یک یا دو پاراگراف) */
  children: ReactNode
  confirmLabel: string
  /** برچسب دکمهٔ تأیید هنگام اجرای عملیات؛ پیش‌فرض همان confirmLabel */
  pendingLabel?: string
  isPending?: boolean
  /** پیام خطای عملیات؛ خالی یعنی خطایی نیست */
  error?: string
  /** رنگ دکمهٔ تأیید: عملیات مخرب قرمز، بقیه اصلی */
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
}

/**
 * دیالوگ تأیید مشترک پنل (حذف، آرشیو و …) روی Modal: دکمهٔ انصراف، دکمهٔ تأیید
 * با برچسب «در حال انجام» و نمایش خطای عملیات زیر پیام.
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  pendingLabel,
  isPending = false,
  error,
  tone = 'danger',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            انصراف
          </button>
          <button type="button" className={`btn btn--${tone}`} disabled={isPending} onClick={onConfirm}>
            {isPending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </button>
        </>
      }
    >
      {children}
      <FormAlert>{error}</FormAlert>
    </Modal>
  )
}
