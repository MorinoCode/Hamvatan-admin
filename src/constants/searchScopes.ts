import type { SearchScope } from '@/types'

// برچسب‌های دامنهٔ جست‌وجو؛ آینهٔ scopeهای سرور (lib/searchStats.js). اگر دامنهٔ
// تازه‌ای اضافه شد، سرور با CHECK ردش می‌کند و همین‌جا هم باید برچسب بگیرد.
export const SEARCH_SCOPE_LABELS: Record<SearchScope, string> = {
  news: 'اخبار',
  jobs: 'آگهی‌های کاری',
  classifieds: 'آگهی‌های متفرقه',
  businesses: 'کسب‌وکارها',
}

export const SEARCH_SCOPE_OPTIONS = [
  { value: 'news', label: SEARCH_SCOPE_LABELS.news },
  { value: 'jobs', label: SEARCH_SCOPE_LABELS.jobs },
  { value: 'classifieds', label: SEARCH_SCOPE_LABELS.classifieds },
  { value: 'businesses', label: SEARCH_SCOPE_LABELS.businesses },
]

export const SEARCH_GAP_DAYS = [7, 30, 90] as const

export function searchScopeLabel(scope: SearchScope | null | undefined): string {
  return scope ? (SEARCH_SCOPE_LABELS[scope] ?? scope) : 'همه'
}
