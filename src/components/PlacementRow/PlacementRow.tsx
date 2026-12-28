import './PlacementRow.css'
import { useState } from 'react'
import Badge from '@/components/Badge/Badge'
import type { PlacementPatch } from '@/services/adminService'
import type { AdminPlacement } from '@/types'
import { formatNumber } from '@/utils/format'

interface PlacementRowProps {
  placement: AdminPlacement
  saving: boolean
  error?: string
  onSave: (patch: PlacementPatch) => void
}

export default function PlacementRow({ placement, saving, error, onSave }: PlacementRowProps) {
  const [maxItems, setMaxItems] = useState(String(placement.maxItems))

  const normalizedMax = Number(maxItems)
  const maxChanged = normalizedMax !== placement.maxItems
  const maxInvalid = !Number.isInteger(normalizedMax) || normalizedMax < 1 || normalizedMax > 10

  const isFull = placement.liveAds >= placement.maxItems

  return (
    <tr>
      <td>
        <div className="table__cell-main">
          <span className="table__title">{placement.label}</span>
          {error && <p className="field__error">{error}</p>}
        </div>
      </td>
      <td className="nowrap">
        {!placement.isActive ? (
          <Badge tone="muted">خاموش</Badge>
        ) : isFull ? (
          <Badge tone="warning">
            پر ({formatNumber(placement.liveAds)} از {formatNumber(placement.maxItems)})
          </Badge>
        ) : (
          <Badge tone="success">
            خالی ({formatNumber(placement.liveAds)} از {formatNumber(placement.maxItems)})
          </Badge>
        )}
        {placement.waiting > 0 && (
          <span className="table__meta placement-row__waiting">
            {formatNumber(placement.waiting)} در صف
          </span>
        )}
      </td>
      <td>
        <div className="placement-row__max">
          <input
            className="field__control placement-row__number"
            type="number"
            min={1}
            max={10}
            value={maxItems}
            onChange={(event) => setMaxItems(event.target.value)}
            aria-label={`حداکثر تبلیغ هم‌زمان ${placement.label}`}
          />
          {maxChanged && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={maxInvalid || saving}
              onClick={() => onSave({ maxItems: normalizedMax })}
            >
              {saving ? 'ذخیره…' : 'ذخیره'}
            </button>
          )}
        </div>
      </td>
      <td>
        <div className="table__actions">
          <button
            type="button"
            className={`btn btn--sm ${placement.isActive ? 'btn--ghost' : 'btn--primary'}`}
            disabled={saving}
            onClick={() => onSave({ isActive: !placement.isActive })}
          >
            {placement.isActive ? 'خاموش کردن' : 'روشن کردن'}
          </button>
        </div>
      </td>
    </tr>
  )
}
