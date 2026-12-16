import Badge from '@/components/Badge/Badge'
import { useAdRequestCapacity } from '@/hooks/useAdminAdRequests'
import { visiblePlacementCapacity } from '@/lib/placementCapacity'
import { formatNumber } from '@/utils/format'

/**
 * نوار ظرفیت بالای صف: هر جایگاهی که ردیف در انتظار یا آگهی فعال دارد، با
 * «اشغال/ظرفیت»، تعداد در انتظار و نشان پر/آزاد. جای ردیف‌های تکی را می‌گیرد
 * که تا الان فقط داخل خود ردیف دیده می‌شد.
 */
export default function AdRequestCapacityStrip() {
  const capacity = useAdRequestCapacity()
  const rows = visiblePlacementCapacity(capacity.data?.items ?? [])
  if (!rows.length) return null

  return (
    <section className="ad-capacity" aria-label="ظرفیت جایگاه‌ها" data-testid="capacity-strip">
      <h2 className="ad-capacity__title">ظرفیت جایگاه‌ها</h2>
      <ul className="ad-capacity__list">
        {rows.map((row) => (
          <li key={row.code} className={`ad-capacity__item${row.full ? ' is-full' : ''}`}>
            <span className="ad-capacity__label">{row.label}</span>
            <span className="ad-capacity__meta">
              {formatNumber(row.live)} از {formatNumber(row.maxItems)} اشغال ·{' '}
              {formatNumber(row.pending)} در انتظار
            </span>
            <Badge tone={row.full ? 'danger' : 'success'}>{row.full ? 'پر' : 'آزاد'}</Badge>
          </li>
        ))}
      </ul>
    </section>
  )
}
