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

function parsePriceInput(raw: string): { valid: boolean; value: number | null } {
  const trimmed = raw.trim()
  if (!trimmed) return { valid: true, value: null }
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 99_999_999) {
    return { valid: false, value: null }
  }
  return { valid: true, value: Math.round(parsed * 100) / 100 }
}

export default function PlacementRow({ placement, saving, error, onSave }: PlacementRowProps) {
  const [maxItems, setMaxItems] = useState(String(placement.maxItems))
  const [basePrice, setBasePrice] = useState(
    placement.basePrice === null || placement.basePrice === undefined ? '' : String(placement.basePrice),
  )
  const [monthlyPrice, setMonthlyPrice] = useState(
    placement.monthlyPrice === null || placement.monthlyPrice === undefined
      ? ''
      : String(placement.monthlyPrice),
  )

  const normalizedMax = Number(maxItems)
  const maxChanged = normalizedMax !== placement.maxItems
  const maxInvalid = !Number.isInteger(normalizedMax) || normalizedMax < 1 || normalizedMax > 10

  const parsedBase = parsePriceInput(basePrice)
  const currentBase = placement.basePrice ?? null
  const baseChanged = parsedBase.valid ? parsedBase.value !== currentBase : true

  const parsedMonthly = parsePriceInput(monthlyPrice)
  const currentMonthly = placement.monthlyPrice ?? null
  const monthlyChanged = parsedMonthly.valid ? parsedMonthly.value !== currentMonthly : true

  const hasChanges = maxChanged || baseChanged || monthlyChanged
  const hasInvalid =
    (maxChanged && maxInvalid) || !parsedBase.valid || !parsedMonthly.valid

  const isFull = placement.liveAds >= placement.maxItems

  const handleSave = () => {
    if (hasInvalid || !hasChanges) return
    const patch: PlacementPatch = {}
    if (maxChanged) patch.maxItems = normalizedMax
    if (baseChanged) patch.basePrice = parsedBase.value
    if (monthlyChanged) patch.monthlyPrice = parsedMonthly.value
    onSave(patch)
  }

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
        </div>
      </td>
      <td>
        <input
          className="field__control placement-row__price"
          type="number"
          min={0}
          step={10}
          dir="ltr"
          placeholder="توافقی"
          value={basePrice}
          onChange={(event) => setBasePrice(event.target.value)}
          aria-label={`قیمت هفتگی ${placement.label}`}
        />
      </td>
      <td>
        <input
          className="field__control placement-row__price"
          type="number"
          min={0}
          step={10}
          dir="ltr"
          placeholder="توافقی"
          value={monthlyPrice}
          onChange={(event) => setMonthlyPrice(event.target.value)}
          aria-label={`قیمت ماهانه ${placement.label}`}
        />
      </td>
      <td>
        <div className="table__actions">
          {hasChanges && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={hasInvalid || saving}
              onClick={handleSave}
            >
              {saving ? 'ذخیره…' : 'ذخیره'}
            </button>
          )}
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
