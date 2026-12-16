import './PlacementCalendar.css'
import { useState } from 'react'
import type { PlacementCalendar as CalendarData } from '@/types'
import { formatNumber } from '@/utils/format'

interface PlacementCalendarProps {
  data: CalendarData | undefined
  loading: boolean
  error?: string
}

// تقویم نوارهای کمپین: هر جایگاه یک ردیف و هر کمپین یک نوار روی بازه روزها.
// هدف پاسخ فوری به «آیا این جایگاه در این بازه جا دارد؟» است، نه تقویم کامل.
export default function PlacementCalendar({ data, loading, error }: PlacementCalendarProps) {
  // جایگاه‌های بی‌کمپین پیش‌فرض جمع‌اند تا فهرست بلند ردیف‌های «خالی» صفحه را پر نکند.
  const [showAll, setShowAll] = useState(false)
  if (loading) return <p className="muted">در حال ساخت تقویم…</p>
  if (error) return <p className="field__error">{error}</p>
  if (!data) return null

  const fromMs = new Date(`${data.from}T00:00:00Z`).getTime()
  const span = data.days * 86_400_000
  const ticks = Array.from({ length: Math.ceil(data.days / 7) }, (_, index) => index * 7)
  const booked = data.placements.filter((placement) => placement.bars.length > 0)
  const emptyCount = data.placements.length - booked.length
  const rows = showAll ? data.placements : booked

  return (
    <div className="placement-calendar">
      {booked.length === 0 && !showAll && (
        <p className="placement-calendar__none">در این بازه هیچ کمپینی در هیچ جایگاهی رزرو نشده است.</p>
      )}

      {rows.length > 0 && (
        <div className="placement-calendar__axis">
          {ticks.map((offset) => {
            const day = new Date(fromMs + offset * 86_400_000).toISOString().slice(5, 10)
            return (
              <span key={offset} style={{ right: `${(offset / data.days) * 100}%` }}>
                {day}
              </span>
            )
          })}
        </div>
      )}

      {rows.map((placement) => (
        <div className="placement-calendar__row" key={placement.code}>
          <div className="placement-calendar__label">
            <strong>{placement.label}</strong>
            <span className="muted">ظرفیت {formatNumber(placement.maxItems)}</span>
          </div>
          <div
            className="placement-calendar__track"
            // هر کمپین یک خط جدا دارد؛ ارتفاع ردیف به تعداد نوارها بستگی دارد.
            style={{ height: `${Math.max(1, placement.bars.length) * 26 + 6}px` }}
          >
            {ticks.map((offset) => (
              <span
                key={offset}
                className="placement-calendar__tick"
                style={{ right: `${(offset / data.days) * 100}%` }}
              />
            ))}
            {placement.bars.length === 0 && (
              <span className="placement-calendar__empty">خالی</span>
            )}
            {placement.bars.map((bar, index) => {
              const start = Math.max(new Date(bar.startsAt).getTime(), fromMs)
              const end = Math.min(new Date(bar.endsAt).getTime(), fromMs + span)
              const left = ((start - fromMs) / span) * 100
              const width = Math.max(1.5, ((end - start) / span) * 100)
              return (
                <span
                  key={`${bar.campaignId}-${bar.creativeId}`}
                  className="placement-calendar__bar"
                  style={{ right: `${left}%`, width: `${width}%`, top: `${index * 26 + 3}px` }}
                  title={`${bar.title || bar.name} — ${bar.advertiserName}`}
                >
                  {bar.title || bar.name}
                </span>
              )
            })}
          </div>
        </div>
      ))}

      {emptyCount > 0 && (
        <button
          type="button"
          className="btn btn--ghost btn--sm placement-calendar__toggle"
          onClick={() => setShowAll((value) => !value)}
        >
          {showAll
            ? 'فقط جایگاه‌های دارای کمپین را نشان بده'
            : `نمایش ${formatNumber(emptyCount)} جایگاه بدون کمپین`}
        </button>
      )}
    </div>
  )
}
