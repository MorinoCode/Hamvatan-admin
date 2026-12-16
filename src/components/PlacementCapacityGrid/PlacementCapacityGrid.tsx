import './PlacementCapacityGrid.css'
import { useState } from 'react'
import Badge from '@/components/Badge/Badge'
import type { PlacementCapacity } from '@/types'
import { formatDate, formatNumber } from '@/utils/format'

interface PlacementCapacityGridProps {
  placements: PlacementCapacity[]
}

function isBusy(placement: PlacementCapacity): boolean {
  return placement.days.some((day) => day.booked > 0)
}

// جدول روزانهٔ ظرفیت: هر مربع یک روز. جایگاه‌های کاملاً آزاد پیش‌فرض جمع می‌شوند
// تا مدیر فقط ردیف‌هایی را ببیند که واقعاً رزرو دارند.
export default function PlacementCapacityGrid({ placements }: PlacementCapacityGridProps) {
  const [showAll, setShowAll] = useState(false)
  const busy = placements.filter(isBusy)
  const freeCount = placements.length - busy.length
  const visible = showAll ? placements : busy

  return (
    <div className="capacity-grid">
      <ul className="capacity-legend" aria-label="راهنمای رنگ‌ها">
        <li>
          <span className="capacity-day" aria-hidden="true" /> آزاد
        </li>
        <li>
          <span className="capacity-day is-partial" aria-hidden="true" /> بخشی رزرو شده (هنوز جا دارد)
        </li>
        <li>
          <span className="capacity-day is-full" aria-hidden="true" /> پر (تبلیغ تازه نمی‌شود تأیید کرد)
        </li>
      </ul>

      {busy.length === 0 && !showAll && (
        <p className="capacity-grid__empty">در این بازه هیچ جایگاهی رزرو نشده؛ همهٔ جایگاه‌ها آزادند.</p>
      )}

      {visible.length > 0 && (
        <div className="capacity-list">
          {visible.map((item) => (
            <div className="capacity-row" key={item.code}>
              <div className="capacity-row__head">
                <strong>{item.label}</strong>
                {isBusy(item) ? (
                  <span className="capacity-row__summary">
                    {item.fullDays > 0 && <Badge tone="danger">{formatNumber(item.fullDays)} روز پر</Badge>}
                    <span className="muted">
                      شلوغ‌ترین روز: {formatNumber(item.peakBooked)} تبلیغ از {formatNumber(item.maxItems)} جا
                    </span>
                  </span>
                ) : (
                  <Badge tone="success">کاملاً آزاد</Badge>
                )}
              </div>
              <div className="capacity-days" aria-label={`ظرفیت ${item.label}`}>
                {item.days.map((day) => (
                  <span
                    key={day.date}
                    className={`capacity-day${day.full ? ' is-full' : day.booked > 0 ? ' is-partial' : ''}`}
                    title={`${formatDate(day.date)}: ${formatNumber(day.booked)} از ${formatNumber(item.maxItems)} جا رزرو شده`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {freeCount > 0 && (
        <button type="button" className="btn btn--ghost btn--sm capacity-grid__toggle" onClick={() => setShowAll((value) => !value)}>
          {showAll
            ? 'فقط جایگاه‌های رزروشده را نشان بده'
            : `نمایش ${formatNumber(freeCount)} جایگاه کاملاً آزاد`}
        </button>
      )}
    </div>
  )
}
