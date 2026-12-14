import { useState } from 'react'
import { PAGE_SIZES } from '@/hooks/useListUrlState'
import './Pagination.css'

interface PaginationProps {
  offset: number
  size: number
  total: number
  onOffsetChange: (offset: number) => void
  onSizeChange?: (size: number) => void
}

/** نوار صفحه‌بندی پنل: بازه ردیف‌ها، شماره صفحه‌ها، اندازه صفحه و پرش. */
export default function Pagination({
  offset,
  size,
  total,
  onOffsetChange,
  onSizeChange,
}: PaginationProps) {
  const [jump, setJump] = useState('')
  const pageCount = Math.max(1, Math.ceil(total / size))
  const page = Math.min(pageCount, Math.floor(offset / size) + 1)
  const firstRow = total === 0 ? 0 : Math.min(offset + 1, total)
  const lastRow = Math.min(offset + size, total)

  const goToPage = (next: number) => {
    const safe = Math.max(1, Math.min(pageCount, next))
    onOffsetChange((safe - 1) * size)
  }

  const start = Math.max(1, Math.min(page - 2, pageCount - 4))
  const end = Math.min(pageCount, start + 4)
  const numbers: number[] = []
  for (let index = start; index <= end; index += 1) numbers.push(index)

  return (
    <div className="pagination">
      <span className="muted">
        {firstRow}–{lastRow} از {total}
      </span>

      <div className="pagination__actions">
        {onSizeChange && (
          <label className="pagination__size">
            <span className="muted">در صفحه</span>
            <select
              className="field__control field__control--sm"
              value={size}
              onChange={(event) => onSizeChange(Number(event.target.value))}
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
          onClick={() => goToPage(page - 1)}
          disabled={page <= 1}
        >
          قبلی
        </button>

        <ul className="pagination__pages">
          {numbers.map((number) => (
            <li key={number}>
              <button
                type="button"
                className={`pagination__page ${number === page ? 'is-active' : ''}`}
                onClick={() => goToPage(number)}
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </button>
            </li>
          ))}
        </ul>

        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => goToPage(page + 1)}
          disabled={page >= pageCount}
        >
          بعدی
        </button>

        {onSizeChange && pageCount > 1 && (
          <form
            className="pagination__jump"
            onSubmit={(event) => {
              event.preventDefault()
              const target = Number(jump)
              if (Number.isFinite(target) && target >= 1) goToPage(target)
              setJump('')
            }}
          >
            <input
              className="field__control field__control--sm"
              inputMode="numeric"
              value={jump}
              onChange={(event) => setJump(event.target.value.replace(/[^\d]/g, ''))}
              placeholder="صفحه"
              aria-label="پرش به صفحه"
            />
            <button type="submit" className="btn btn--ghost btn--sm">
              برو
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
