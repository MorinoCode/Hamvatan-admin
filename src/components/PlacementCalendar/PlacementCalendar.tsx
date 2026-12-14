import './PlacementCalendar.css'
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
  if (loading) return <p className="muted">در حال ساخت تقویم…</p>
  if (error) return <p className="field__error">{error}</p>
  if (!data) return null

  const fromMs = new Date(`${data.from}T00:00:00Z`).getTime()
  const span = data.days * 86_400_000
  const ticks = Array.from({ length: Math.ceil(data.days / 7) }, (_, index) => index * 7)

  return (
    <div className="placement-calendar">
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

      {data.placements.map((placement) => (
        <div className="placement-calendar__row" key={placement.code}>
          <div className="placement-calendar__label">
            <strong>{placement.label}</strong>
            <span className="muted">ظرفیت {formatNumber(placement.maxItems)}</span>
          </div>
          <div className="placement-calendar__track">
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
                  style={{ right: `${left}%`, width: `${width}%`, top: `${index * 26}px` }}
                  title={`${bar.title || bar.name} — ${bar.advertiserName}`}
                >
                  {bar.title || bar.name}
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
