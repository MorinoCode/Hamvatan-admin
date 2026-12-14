import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  PAGE_SIZES,
  popListCursor,
  pushListCursor,
  readListUrlState,
  resetListPaging,
  writeListLimit,
  writeListPage,
} from '@/lib/listUrlState'
import type { ListMode, ListUrlOptions } from '@/lib/listUrlState'

export { PAGE_SIZES }
export type { ListMode }

/**
 * منبع واحد وضعیت فهرست‌های پنل: همه‌چیز در URL ذخیره می‌شود تا رفرش،
 * Back/Forward و لینک اشتراکی همان صفحه را بازگردانند.
 *
 * - حالت `offset` (پیش‌فرض): `?page=2&limit=50`.
 * - حالت `cursor`: `?cursor=...&limit=50` و مسیر صفحه‌های قبلی در `trail`
 *   (جدا شده با `~`) تا «قبلی» هم بدون شمارش کل کار کند.
 * - با prefix می‌شود دو فهرست مستقل در یک صفحه داشت
 *   (مثلاً `advertiserPage`/`advertiserLimit` و `campaignPage`/`campaignLimit`).
 *
 * منطق خواندن/نوشتن خالص در `@/lib/listUrlState` است و با تست پوشش دارد.
 */
export function useListUrlState(prefix = '', defaultLimit = 20, mode: ListMode = 'offset') {
  const [params, setParams] = useSearchParams()
  const options = useMemo<ListUrlOptions>(
    () => ({ prefix, defaultLimit, mode }),
    [prefix, defaultLimit, mode],
  )
  const state = readListUrlState(params, options)

  const write = useCallback((next: URLSearchParams) => setParams(next), [setParams])

  const setPage = useCallback(
    (next: number) => write(writeListPage(params, next, options)),
    [write, params, options],
  )

  // تغییر اندازهٔ صفحه به صفحهٔ اول برمی‌گردد تا شمارهٔ صفحه/مسیر cursor بی‌معنا نشود.
  const setSize = useCallback(
    (next: number) => write(writeListLimit(params, next, options)),
    [write, params, options],
  )

  // سازگاری با فراخوانی‌های offset-محور: offset به شمارهٔ صفحه تبدیل می‌شود.
  const setOffset = useCallback(
    (next: number) => setPage(Math.floor(Math.max(0, next) / state.limit) + 1),
    [setPage, state.limit],
  )

  const setNextCursor = useCallback(
    (next: string | null) => write(pushListCursor(params, next, options)),
    [write, params, options],
  )

  const setPreviousCursor = useCallback(
    () => write(popListCursor(params, options)),
    [write, params, options],
  )

  const resetPaging = useCallback(
    () => write(resetListPaging(params, options)),
    [write, params, options],
  )

  return {
    ...state,
    size: state.limit,
    setPage,
    setSize,
    setLimit: setSize,
    setOffset,
    setNextCursor,
    setPreviousCursor,
    resetPaging,
  }
}
