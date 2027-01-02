import FilterBar from '@/components/FilterBar/FilterBar'
import SelectField from '@/components/SelectField/SelectField'
import { AD_REQUEST_STATUS_OPTIONS } from '@/constants/ads'
import type { AdRequestStatus } from '@/types'
import { formatNumber } from '@/utils/format'

interface AdRequestFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  statusFilter: AdRequestStatus | ''
  onStatusChange: (value: AdRequestStatus | '') => void
  assignedFilter: 'me' | 'unassigned' | ''
  onAssignedChange: (value: 'me' | 'unassigned' | '') => void
  duplicatesFilter: '' | 'only' | 'exclude'
  onDuplicatesChange: (value: '' | 'only' | 'exclude') => void
  overdueOnly: boolean
  onOverdueChange: (value: boolean) => void
  sort: 'oldest' | 'newest'
  onSortChange: (value: 'oldest' | 'newest') => void
  /** برگشت به صفحهٔ اول بعد از هر تغییر فیلتر */
  onFilterChanged: () => void
  count: number
  summary?: { pending: number; duplicates?: number; overdue?: number }
}

/** نوار فیلتر صف: وضعیت، مسئول، تکراری، عقب‌افتاده، ترتیب و جست‌وجو + شمارندهٔ نتیجه. */
export default function AdRequestFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  assignedFilter,
  onAssignedChange,
  duplicatesFilter,
  onDuplicatesChange,
  overdueOnly,
  onOverdueChange,
  sort,
  onSortChange,
  onFilterChanged,
  count,
  summary,
}: AdRequestFiltersProps) {
  return (
    <FilterBar
      filters={
        <>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-status"
              label="وضعیت"
              value={statusFilter}
              onChange={(event) => {
                onStatusChange(event.target.value as AdRequestStatus | '')
                onFilterChanged()
              }}
              options={AD_REQUEST_STATUS_OPTIONS}
              placeholder="همه وضعیت‌ها"
            />
          </div>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-assigned"
              label="مسئول"
              value={assignedFilter}
              onChange={(event) => {
                onAssignedChange(event.target.value as 'me' | 'unassigned' | '')
                onFilterChanged()
              }}
              options={[
                { value: 'me', label: 'به من واگذارشده' },
                { value: 'unassigned', label: 'بدون مسئول' },
              ]}
              placeholder="همه"
            />
          </div>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-duplicates"
              label="تکراری"
              value={duplicatesFilter}
              onChange={(event) => {
                onDuplicatesChange(event.target.value as '' | 'only' | 'exclude')
                onFilterChanged()
              }}
              options={[
                { value: 'only', label: 'فقط تکراری‌ها' },
                { value: 'exclude', label: 'بدون تکراری‌ها' },
              ]}
              placeholder="همه"
            />
          </div>
          <label className="checkbox ad-requests-filter" htmlFor="ad-requests-overdue">
            <input
              id="ad-requests-overdue"
              name="overdueOnly"
              type="checkbox"
              checked={overdueOnly}
              onChange={(event) => {
                onOverdueChange(event.target.checked)
                onFilterChanged()
              }}
            />
            <span>فقط عقب‌افتاده‌ها (بیش از ۴۸ ساعت)</span>
          </label>
          <div className="ad-requests-filter">
            <SelectField
              id="ad-requests-sort"
              label="ترتیب"
              value={sort}
              onChange={(event) => onSortChange(event.target.value as 'oldest' | 'newest')}
              options={[
                { value: 'oldest', label: 'قدیمی‌ترین اول' },
                { value: 'newest', label: 'جدیدترین اول' },
              ]}
            />
          </div>
        </>
      }
      trailing={
        <>
          <span className="ad-requests-count muted" role="status" aria-live="polite">
            {formatNumber(count)} نتیجه در این صفحه · صف: {formatNumber(summary?.pending ?? 0)} در انتظار
            {summary?.duplicates ? ` · ${formatNumber(summary.duplicates)} تکراری` : ''}
            {summary?.overdue ? ` · ${formatNumber(summary.overdue)} عقب‌افتاده` : ''}
          </span>
        </>
      }
    >
      <label className="field__label" htmlFor="ad-requests-search">
        جست‌وجو
      </label>
      <input
        id="ad-requests-search"
        className="field__control"
        value={search}
        onChange={(event) => {
          onSearchChange(event.target.value)
          onFilterChanged()
        }}
        placeholder="نام برند، عنوان، ایمیل یا نشانی مقصد"
      />
    </FilterBar>
  )
}
