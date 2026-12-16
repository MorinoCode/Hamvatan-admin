import './PlacementRow.css'
import { useState } from 'react'
import { placementFormatsLabel, placementPagesLabel } from '@/constants/ads'
import type { AdminPlacement } from '@/types'

interface PlacementRowProps {
  placement: AdminPlacement
  saving: boolean
  error?: string
  onSave: (patch: {
    label: string
    maxItems: number
    isActive: boolean
    basePrice: number | null
  }) => void
}

export default function PlacementRow({ placement, saving, error, onSave }: PlacementRowProps) {
  const [label, setLabel] = useState(placement.label)
  const [maxItems, setMaxItems] = useState(String(placement.maxItems))
  const [isActive, setIsActive] = useState(placement.isActive)
  const [basePrice, setBasePrice] = useState(
    placement.basePrice === null ? '' : String(placement.basePrice),
  )

  const normalizedMax = Number(maxItems)
  const normalizedPrice = basePrice.trim() ? Number(basePrice) : null
  const dirty =
    label.trim() !== placement.label ||
    normalizedMax !== placement.maxItems ||
    isActive !== placement.isActive ||
    normalizedPrice !== placement.basePrice
  const invalid =
    !label.trim() ||
    !Number.isInteger(normalizedMax) ||
    normalizedMax < 1 ||
    normalizedMax > 10 ||
    (normalizedPrice !== null && (!Number.isFinite(normalizedPrice) || normalizedPrice < 0))

  return (
    <tr>
      <td>
        <div className="table__cell-main">
          <span className="mono placement-row__code">{placement.code}</span>
          <span className="table__meta">{placementFormatsLabel(placement.code)}</span>
        </div>
      </td>
      <td className="nowrap">{placementPagesLabel(placement.code)}</td>
      <td>
        <input
          className="field__control placement-row__input"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          aria-label={`برچسب جایگاه ${placement.code}`}
        />
        {error && <p className="field__error">{error}</p>}
      </td>
      <td>
        <input
          className="field__control placement-row__number"
          type="number"
          min={1}
          max={10}
          value={maxItems}
          onChange={(event) => setMaxItems(event.target.value)}
          aria-label={`حداکثر تعداد تبلیغ جایگاه ${placement.code}`}
        />
      </td>
      <td>
        <input
          className="field__control placement-row__number"
          type="number"
          min={0}
          dir="ltr"
          value={basePrice}
          onChange={(event) => setBasePrice(event.target.value)}
          aria-label={`قیمت پایه جایگاه ${placement.code}`}
          placeholder="—"
        />
      </td>
      <td className="nowrap">
        {placement.liveAds} / {placement.totalAds}
        {placement.waiting > 0 && (
          <span className="table__meta">{placement.waiting} در صف</span>
        )}
      </td>
      <td>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
          <span>{isActive ? 'فعال' : 'غیرفعال'}</span>
        </label>
      </td>
      <td>
        <div className="table__actions">
          <button
            type="button"
            // تغییر ذخیره‌نشده: دکمه پررنگ می‌شود تا مدیر یادش نرود ذخیره کند.
            className={`btn btn--sm ${dirty ? 'btn--primary' : 'btn--ghost'}`}
            disabled={!dirty || invalid || saving}
            onClick={() =>
              onSave({
                label: label.trim(),
                maxItems: normalizedMax,
                isActive,
                basePrice: normalizedPrice,
              })
            }
          >
            {saving ? 'ذخیره…' : 'ذخیره'}
          </button>
        </div>
      </td>
    </tr>
  )
}
