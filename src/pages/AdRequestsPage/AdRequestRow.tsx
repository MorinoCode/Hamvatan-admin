import { memo } from 'react'
import Badge from '@/components/Badge/Badge'
import {
  AD_REQUEST_STATUS_LABELS,
  AD_REQUEST_STATUS_TONE,
  AD_TYPE_LABELS,
} from '@/constants/ads'
import type { AdminAdRequest } from '@/types'
import { formatDateTime, formatNumber } from '@/utils/format'
import { ageLabel, isOpenRequest, REJECTION_REASONS } from './adRequestShared'

interface AdRequestRowProps {
  item: AdminAdRequest
  selected: boolean
  onToggleSelected: (id: string) => void
  onPreview: (item: AdminAdRequest) => void
  onApprove: (item: AdminAdRequest) => void
  onEdit: (item: AdminAdRequest) => void
  onNeedsInfo: (item: AdminAdRequest) => void
  onReject: (item: AdminAdRequest) => void
  onAssign: (item: AdminAdRequest) => void
}

/** یک ردیف صف بازبینی: آگهی، جایگاه، درخواست‌دهنده، سن، وضعیت و دکمه‌های اقدام. */
function AdRequestRow({
  item,
  selected,
  onToggleSelected,
  onPreview,
  onApprove,
  onEdit,
  onNeedsInfo,
  onReject,
  onAssign,
}: AdRequestRowProps) {
  const isOpen = isOpenRequest(item)
  return (
    <tr role="row">
      <td className="ad-requests-select" role="cell">
        {isOpen && (
          <input
            type="checkbox"
            aria-label={`انتخاب ${item.title || item.advertiserName}`}
            checked={selected}
            onChange={() => onToggleSelected(item.id)}
          />
        )}
      </td>
      <td data-label="آگهی" role="cell">
        <button type="button" className="ad-requests-ad ad-requests-ad--button" onClick={() => onPreview(item)}>
          {item.imageUrl ? (
            <img
              className="ad-requests-thumb"
              src={item.imageUrl}
              alt=""
              width={item.imageWidth ?? undefined}
              height={item.imageHeight ?? undefined}
            />
          ) : (
            <span className="ad-requests-thumb ad-requests-thumb--empty" aria-hidden="true">
              بدون تصویر
            </span>
          )}
          <span className="table__cell-main">
            <span className="table__title">{item.title || item.advertiserName}</span>
            <span className="table__meta">
              {item.type ? AD_TYPE_LABELS[item.type] : 'درخواست تماس'}
              {item.assignedToName ? ` · مسئول: ${item.assignedToName}` : ''}
            </span>
            {item.duplicateOf && (
              <Badge tone="warning">ارسال تکراری این فرستنده</Badge>
            )}
          </span>
        </button>
      </td>
      <td data-label="جایگاه / ظرفیت" role="cell">
        <div className="table__cell-main">
          <span className="chip">{item.placementLabel ?? 'جایگاه تعیین نشده'}</span>
          {item.placement && (
            <span className="table__meta">
              {formatNumber(item.placementLiveAds)} از {formatNumber(item.placementMaxItems)} ظرفیت
            </span>
          )}
          {item.placement && item.placementMaxItems > 0 && item.placementLiveAds >= item.placementMaxItems && (
            <Badge tone="danger">ظرفیت پر</Badge>
          )}
        </div>
      </td>
      <td data-label="درخواست‌دهنده" role="cell">
        <div className="table__cell-main">
          <span>{item.advertiserName}</span>
          <span className="table__meta">{item.contactName}</span>
          {/* هر دو راه تماس دیده می‌شوند؛ قبلاً یکی جای دیگری را پنهان می‌کرد. */}
          {item.contactEmail && (
            <span className="table__meta" dir="ltr">
              {item.contactEmail}
            </span>
          )}
          {item.contactPhone && (
            <span className="table__meta" dir="ltr">
              {item.contactPhone}
            </span>
          )}
        </div>
      </td>
      <td className="ad-requests-date" data-label="سن" role="cell">{ageLabel(item.createdAt)}</td>
      <td data-label="وضعیت" role="cell">
        <div className="table__cell-main">
          <Badge tone={AD_REQUEST_STATUS_TONE[item.status]}>
            {AD_REQUEST_STATUS_LABELS[item.status]}
          </Badge>
          {item.overdue && <Badge tone="danger">SLA · بیش از ۴۸ ساعت</Badge>}
          {item.status === 'needs_info' && item.reviewNote && (
            <span className="table__meta ad-requests-note">{item.reviewNote}</span>
          )}
          {item.status === 'rejected' && (
            <span className="table__meta ad-requests-note">
              {REJECTION_REASONS.find((entry) => entry.value === item.rejectionReason)?.label ??
                item.reviewNote}
            </span>
          )}
        </div>
      </td>
      <td className="ad-requests-actions" role="cell">
        {isOpen ? (
          <div className="table__actions">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onApprove(item)}
              disabled={!item.placement || !item.type}
              title={
                !item.placement || !item.type
                  ? 'اول جایگاه و قالب را در «ویرایش» تعیین کنید'
                  : item.placementLiveAds >= item.placementMaxItems
                    ? 'ظرفیت این جایگاه پر است؛ در مودال تأیید یکی از آگهی‌های فعال را جایگزین کنید'
                    : undefined
              }
            >
              تأیید
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onEdit(item)}>
              ویرایش
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onNeedsInfo(item)}>
              اطلاعات
            </button>
            <button type="button" className="btn btn--danger btn--sm" onClick={() => onReject(item)}>
              رد
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onAssign(item)}>
              واگذاری
            </button>
          </div>
        ) : (
          <span className="table__meta">{formatDateTime(item.reviewedAt)}</span>
        )}
      </td>
    </tr>
  )
}

export default memo(AdRequestRow)
