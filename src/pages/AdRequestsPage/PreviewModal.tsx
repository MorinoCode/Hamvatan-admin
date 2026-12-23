import FormAlert from '@/components/FormAlert/FormAlert'
import Modal from '@/components/Modal/Modal'
import { AD_TYPE_LABELS } from '@/constants/ads'
import type { AdminAdRequest } from '@/types'
import { formatDateTime } from '@/utils/format'
import { safeMediaSrc } from '@/utils/safeUrl'

interface PreviewModalProps {
  item: AdminAdRequest
  onClose: () => void
  /** فیلتر صف روی نام همین فرستنده (برای ارسال‌های تکراری) */
  onShowSender: (advertiserName: string) => void
}

/** مودال پیش‌نمایش آگهی با قاب دسکتاپ/موبایل و مشخصات درخواست. */
export default function PreviewModal({ item: preview, onClose, onShowSender }: PreviewModalProps) {
  const safeImageUrl = safeMediaSrc(preview.imageUrl)
  return (
    <Modal open title="پیش‌نمایش آگهی" size="lg" onClose={onClose}>
      <div className="ad-requests-summary">
        {safeImageUrl && (
          <div className="ad-preview__frames">
            <div className="ad-preview__device ad-preview__device--desktop" dir="rtl">
              <span className="ad-preview__label">دسکتاپ · ۱۲۸۰px</span>
              <img className="ad-requests-summary__image" src={safeImageUrl} alt="" referrerPolicy="no-referrer" />
            </div>
            <div className="ad-preview__device ad-preview__device--mobile" dir="rtl">
              <span className="ad-preview__label">موبایل · ۳۹۰px</span>
              <img className="ad-requests-summary__image" src={safeImageUrl} alt="" referrerPolicy="no-referrer" />
            </div>
          </div>
        )}
        <div className="ad-requests-summary__grid">
          <dt>عنوان</dt>
          <dd>{preview.title || '—'}</dd>
          <dt>برند</dt>
          <dd>{preview.advertiserName}</dd>
          <dt>جایگاه</dt>
          <dd>{preview.placementLabel ?? 'بعد از تماس تعیین می‌شود'}</dd>
          <dt>قالب</dt>
          <dd>{preview.type ? AD_TYPE_LABELS[preview.type] : '—'}</dd>
          <dt>مقصد</dt>
          <dd dir="ltr">{preview.targetUrl || '—'}</dd>
          <dt>نام تماس</dt>
          <dd>{preview.contactName || '—'}</dd>
          <dt>تلفن</dt>
          <dd dir="ltr">{preview.contactPhone || '—'}</dd>
          <dt>ایمیل</dt>
          <dd dir="ltr">{preview.contactEmail || '—'}</dd>
          {preview.message && (
            <>
              <dt>پیام</dt>
              <dd>{preview.message}</dd>
            </>
          )}
          <dt>ثبت</dt>
          <dd>{formatDateTime(preview.createdAt)}</dd>
        </div>
        {preview.description && <p>{preview.description}</p>}
        {preview.duplicateOf && (
          <FormAlert tone="info">
            این درخواست، ارسال تکراری همین فرستنده است.{' '}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => onShowSender(preview.advertiserName)}
            >
              نمایش همهٔ درخواست‌های این فرستنده
            </button>
          </FormAlert>
        )}
      </div>
    </Modal>
  )
}
