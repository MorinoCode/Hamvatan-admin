import Badge from '@/components/Badge/Badge'
import { AD_STATE_LABELS, AD_STATE_TONE, AD_TYPE_LABELS, placementAccepts } from '@/constants/ads'
import type { AdminAd } from '@/types'
import { formatDate } from '@/utils/format'
import { safeMediaSrc } from '@/utils/safeUrl'

interface AdTableRowProps {
  ad: AdminAd
  placementLabel: (code: string) => string
  updatePending: boolean
  restorePending: boolean
  onPreview: (ad: AdminAd) => void
  onEdit: (ad: AdminAd) => void
  onToggleActive: (ad: AdminAd) => void
  onRestore: (id: string) => void
  onArchive: (ad: AdminAd) => void
}

export default function AdTableRow({
  ad,
  placementLabel,
  updatePending,
  restorePending,
  onPreview,
  onEdit,
  onToggleActive,
  onRestore,
  onArchive,
}: AdTableRowProps) {
  return (
    <tr>
      <td>
        <div className="ads-item">
          {safeMediaSrc(ad.imageUrl) && (
            <img
              className="ads-thumb"
              src={safeMediaSrc(ad.imageUrl)!}
              alt=""
              referrerPolicy="no-referrer"
            />
          )}
          <div className="table__cell-main">
            <span className="table__title">{ad.title || '(بدون عنوان)'}</span>
            <span className="table__meta">
              {ad.sponsor || ad.advertiser.name} · {AD_TYPE_LABELS[ad.type]}
            </span>
          </div>
        </div>
      </td>
      <td>
        <div className="chip-list">
          {ad.placements.length === 0 && ad.waitlistedPlacements.length === 0 && (
            <span className="table__meta">بدون جایگاه</span>
          )}
          {ad.placements.map((code) => (
            <span
              key={code}
              className={`chip ${placementAccepts(code, ad.type) === false ? 'chip--warn' : ''}`}
              title={
                placementAccepts(code, ad.type) === false
                  ? 'قالب این آگهی در این جایگاه نمایش داده نمی‌شود'
                  : placementLabel(code)
              }
            >
              {placementLabel(code)}
            </span>
          ))}
          {ad.waitlistedPlacements.map((code) => (
            <span
              key={`wait-${code}`}
              className="chip chip--warn"
              title="در صف انتظار؛ با آزاد شدن ظرفیت خودکار فعال می‌شود"
            >
              {placementLabel(code)} · صف انتظار
            </span>
          ))}
        </div>
      </td>
      <td className="ads-dates">
        <span>{formatDate(ad.campaign.startsAt)}</span>
        <span className="table__meta">تا {formatDate(ad.campaign.endsAt)}</span>
      </td>
      <td>
        <Badge tone={AD_STATE_TONE[ad.state]}>{AD_STATE_LABELS[ad.state]}</Badge>
      </td>
      <td>
        <div className="table__actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onPreview(ad)}>
            پیش‌نمایش
          </button>
          {ad.state === 'archived' ? (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onRestore(ad.id)}
              disabled={restorePending}
            >
              بازیابی
            </button>
          ) : (
            <>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(ad)}>
                ویرایش
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => onToggleActive(ad)}
                disabled={updatePending}
              >
                {ad.isActive ? 'خاموش' : 'فعال'}
              </button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => onArchive(ad)}>
                آرشیو
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}
