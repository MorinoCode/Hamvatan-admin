import type { AdRequestPlacementCapacity } from '@/types'

/**
 * جایگاه‌هایی که بالای صف ارزش دیدن دارند: یا ردیفی در همان جایگاه در انتظار
 * است، یا آگهی فعالی همین حالا در آن نمایش داده می‌شود.
 *
 * ترتیب: پرها اول (چون علت ۴۰۹/جایگزینی‌اند)، بعد بیشترین ردیف در انتظار،
 * و در آخر کد جایگاه تا ترتیب پایدار بماند.
 */
export function visiblePlacementCapacity(
  items: AdRequestPlacementCapacity[],
): AdRequestPlacementCapacity[] {
  return [...items]
    .filter((item) => item.pending > 0 || item.live > 0)
    .sort(
      (a, b) =>
        Number(b.full) - Number(a.full) ||
        b.pending - a.pending ||
        a.code.localeCompare(b.code),
    )
}
