import { useQuery } from '@tanstack/react-query'
import { fetchSearchGaps } from '@/services/adminService'
import type { SearchScope } from '@/types'

export const searchGapKeys = {
  report: (params: { scope?: SearchScope | ''; days: number }) =>
    ['admin', 'search-gaps', params] as const,
}

/**
 * گزارش شکاف جست‌وجو. تجمیع سمت سرور روزانه است، پس تازه‌سازی زودتر از یک
 * دقیقه ارزشی ندارد؛ بازه/دامنه با هر تغییر فیلتر کلید تازه می‌سازد.
 */
export function useSearchGaps(params: { scope?: SearchScope | ''; days: number }) {
  return useQuery({
    queryKey: searchGapKeys.report(params),
    queryFn: () => fetchSearchGaps(params),
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  })
}
