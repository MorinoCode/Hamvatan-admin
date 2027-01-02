import {
  AD_TYPE_LABELS,
  placementAccepts,
  placementPagesLabel,
} from '@/constants/ads'
import type { AdminPlacement, AdType } from '@/types'

interface PlacementGroup {
  id: string
  label: string
  items: AdminPlacement[]
}

interface AdPlacementSelectorProps {
  type: AdType
  groupedPlacements: PlacementGroup[]
  visibleCount: number
  placementCodes: string[]
  capacityByCode: Map<string, { booked: number; maxItems: number; full: boolean }>
  availabilityPending: boolean
  hasQueueWait: boolean
  queue: boolean
  error?: string
  onToggle: (code: string) => void
  onSelectAvailableOnly: () => void
  onQueueChange: (checked: boolean) => void
}

export default function AdPlacementSelector({
  type,
  groupedPlacements,
  visibleCount,
  placementCodes,
  capacityByCode,
  availabilityPending,
  hasQueueWait,
  queue,
  error,
  onToggle,
  onSelectAvailableOnly,
  onQueueChange,
}: AdPlacementSelectorProps) {
  return (
    <div className="form-grid--full field">
      <div className="ad-placement-head">
        <span className="field__label">
          جایگاه‌های نمایش
          <span className="field__required" aria-hidden="true">
            *
          </span>
        </span>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onSelectAvailableOnly}
          disabled={visibleCount === 0 || availabilityPending}
        >
          فقط جایگاه‌های خالی
        </button>
      </div>

      {visibleCount === 0 ? (
        <p className="field__hint">جایگاهی ثبت نشده است.</p>
      ) : (
        <div className="ad-placement-groups">
          {groupedPlacements.map((group) => (
            <div key={group.id} className="ad-placement-group">
              <span className="ad-placement-group__title">{group.label}</span>
              <div className="checkbox-grid">
                {group.items.map((placement) => {
                  const checked = placementCodes.includes(placement.code)
                  const accepts = placementAccepts(placement.code, type)
                  const capacity = capacityByCode.get(placement.code)

                  return (
                    <label
                      key={placement.code}
                      className={`checkbox-card ${checked ? 'is-checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggle(placement.code)}
                      />
                      <span className="checkbox-card__text">
                        <span>{placement.label}</span>
                        <span className="checkbox-card__code">{placementPagesLabel(placement.code)}</span>
                        {capacity && (
                          <span className={`field__hint${capacity.full ? ' checkbox-card__capacity--full' : ''}`}>
                            {capacity.full ? 'پر' : 'خالی'} ({capacity.booked} از {capacity.maxItems})
                          </span>
                        )}
                        {accepts === false && (
                          <span className="field__error">
                            این جایگاه {AD_TYPE_LABELS[type]} را نمایش نمی‌دهد
                          </span>
                        )}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {hasQueueWait && (
        <label className="checkbox">
          <input type="checkbox" checked={queue} onChange={(event) => onQueueChange(event.target.checked)} />
          <span>قرار دادن در صف انتظار تا آزاد شدن ظرفیت</span>
        </label>
      )}
      {error && <p className="field__error">{error}</p>}
    </div>
  )
}
