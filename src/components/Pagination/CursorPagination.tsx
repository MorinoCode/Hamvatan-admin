import { useId } from 'react'
import { PAGE_SIZES } from '@/hooks/useListUrlState'
import { formatNumber } from '@/utils/format'
import './Pagination.css'

interface CursorPaginationProps {
  limit: number
  /** تعداد ردیف‌های همین صفحه (total در حالت keyset وجود ندارد). */
  count: number
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
  onLimitChange?: (limit: number) => void
  busy?: boolean
}

/**
 * نوار صفحه‌بندی keyset: قبلی/بعدی بر اساس cursor و hasMore، بدون شمارش کل.
 * انتخاب اندازهٔ صفحه اینجا هم هست، اما «پرش به صفحه» فقط در فهرست‌های
 * offset-محور معنا دارد و در این نوار نمایش داده نمی‌شود.
 */
export default function CursorPagination({
  limit,
  count,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onLimitChange,
  busy = false,
}: CursorPaginationProps) {
  const sizeId = useId()
  return (
    <div className="pagination">
      <span className="muted">{formatNumber(count)} مورد در این صفحه</span>

      <div className="pagination__actions">
        {onLimitChange && (
          <label className="pagination__size" htmlFor={sizeId}>
            <span className="muted">در صفحه</span>
            <select
              id={sizeId}
              name="pageSize"
              className="field__control field__control--sm"
              value={limit}
              onChange={(event) => onLimitChange(Number(event.target.value))}
            >
              {PAGE_SIZES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onPrevious}
          disabled={!hasPrevious || busy}
        >
          قبلی
        </button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onNext}
          disabled={!hasNext || busy}
        >
          {busy ? 'در حال بارگذاری…' : 'بعدی'}
        </button>
      </div>
    </div>
  )
}
