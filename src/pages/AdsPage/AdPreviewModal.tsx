import Modal from '@/components/Modal/Modal'
import type { AdminAd } from '@/types'
import { safeHttpUrl, safeMediaSrc } from '@/utils/safeUrl'

function AdPreviewCard({ ad }: { ad: AdminAd }) {
  const imageSrc = safeMediaSrc(ad.imageUrl)
  const targetHref = safeHttpUrl(ad.targetUrl)

  return (
    <div className="ad-preview__card">
      {imageSrc && (
        <img
          className="ad-preview__image"
          src={imageSrc}
          alt=""
          width={ad.imageWidth ?? undefined}
          height={ad.imageHeight ?? undefined}
          referrerPolicy="no-referrer"
        />
      )}
      {ad.title && <strong>{ad.title}</strong>}
      {ad.description && <p>{ad.description}</p>}
      <span className="chip">{ad.sponsor || ad.advertiser.name}</span>
      {targetHref ? (
        <a href={targetHref} target="_blank" rel="noopener noreferrer" dir="ltr">
          {ad.ctaLabel || ad.targetUrl}
        </a>
      ) : (
        <span className="muted">بدون لینک (فقط نمایش)</span>
      )}
    </div>
  )
}

interface AdPreviewModalProps {
  ad: AdminAd | null
  onClose: () => void
}

export default function AdPreviewModal({ ad, onClose }: AdPreviewModalProps) {
  return (
    <Modal open={Boolean(ad)} title="پیش‌نمایش آگهی" size="lg" onClose={onClose}>
      {ad && (
        <div className="ad-preview">
          <div className="ad-preview__frames">
            <div className="ad-preview__device ad-preview__device--desktop" dir="rtl">
              <span className="ad-preview__label">دسکتاپ · ۱۲۸۰px</span>
              <AdPreviewCard ad={ad} />
            </div>
            <div className="ad-preview__device ad-preview__device--mobile" dir="rtl">
              <span className="ad-preview__label">موبایل · ۳۹۰px</span>
              <AdPreviewCard ad={ad} />
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}
