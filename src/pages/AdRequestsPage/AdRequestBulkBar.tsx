import { formatNumber } from '@/utils/format'
import { BULK_MAX_ROWS } from './adRequestShared'

interface AdRequestBulkBarProps {
  count: number
  onClear: () => void
  onOpen: () => void
}

/** نوار انتخاب گروهی: تعداد انتخاب‌شده‌ها، پاک کردن و باز کردن مودال اقدام گروهی. */
export default function AdRequestBulkBar({ count, onClear, onOpen }: AdRequestBulkBarProps) {
  return (
    <div className="ad-requests-bulk">
      <span>
        {formatNumber(count)} مورد انتخاب شده
        {count >= BULK_MAX_ROWS && ` (حداکثر ${formatNumber(BULK_MAX_ROWS)} ردیف)`}
      </span>
      <button type="button" className="btn btn--ghost btn--sm" onClick={onClear}>
        پاک کردن
      </button>
      <button type="button" className="btn btn--primary btn--sm" onClick={onOpen}>
        اقدام گروهی
      </button>
    </div>
  )
}
