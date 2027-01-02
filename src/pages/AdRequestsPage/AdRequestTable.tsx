import type { AdminAdRequest } from '@/types'
import AdRequestRow from './AdRequestRow'
import { BULK_MAX_ROWS, isOpenRequest } from './adRequestShared'

export interface AdRequestRowActions {
  onPreview: (item: AdminAdRequest) => void
  onApprove: (item: AdminAdRequest) => void
  onEdit: (item: AdminAdRequest) => void
  onNeedsInfo: (item: AdminAdRequest) => void
  onReject: (item: AdminAdRequest) => void
  onAssign: (item: AdminAdRequest) => void
}

interface AdRequestTableProps extends AdRequestRowActions {
  items: AdminAdRequest[]
  selected: string[]
  onSelectedChange: (ids: string[]) => void
  onToggleSelected: (id: string) => void
}

/** جدول صف بازبینی با انتخاب همهٔ موارد باز (تا سقف عملیات گروهی). */
export default function AdRequestTable({
  items,
  selected,
  onSelectedChange,
  onToggleSelected,
  ...actions
}: AdRequestTableProps) {
  const openable = items.filter(isOpenRequest)
  const allOpenSelected = openable.length > 0 && openable.every((item) => selected.includes(item.id))

  return (
    <div className="table-wrap">
      <table className="table ad-requests-table" role="table" aria-label="درخواست‌های آگهی">
        <thead role="rowgroup">
          <tr role="row">
            <th>
              <input
                id="ad-requests-select-all"
                name="selectAll"
                type="checkbox"
                aria-label="انتخاب همه موارد باز"
                checked={allOpenSelected}
                onChange={(event) =>
                  onSelectedChange(event.target.checked ? openable.slice(0, BULK_MAX_ROWS).map((item) => item.id) : [])
                }
              />
            </th>
            <th>آگهی</th>
            <th>جایگاه / ظرفیت</th>
            <th>درخواست‌دهنده</th>
            <th>سن</th>
            <th>وضعیت</th>
            <th />
          </tr>
        </thead>
        <tbody role="rowgroup">
          {items.map((item) => (
            <AdRequestRow
              key={item.id}
              item={item}
              selected={selected.includes(item.id)}
              onToggleSelected={onToggleSelected}
              {...actions}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
