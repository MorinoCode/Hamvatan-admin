import { ROUTES } from '@/config/routes'
import type { AttentionCounts } from '@/types'

export interface AttentionItem {
  key: keyof AttentionCounts
  to: string
  label: string
  /** جملهٔ کوتاه و ساده که می‌گوید این کار چیست و چه باید کرد. */
  hint: string
}

// منبع واحد «کارهای منتظر رسیدگی»: داشبورد کارت می‌سازد و منوی کنار عدد کنار هر بخش را.
export const ATTENTION_ITEMS: AttentionItem[] = [
  {
    key: 'adRequests',
    to: ROUTES.adRequests,
    label: 'درخواست تبلیغ',
    hint: 'تبلیغ‌هایی که مشتری از سایت فرستاده و منتظر تأیید یا رد شماست.',
  },
  {
    key: 'listings',
    to: ROUTES.listings,
    label: 'آگهی کاربر',
    hint: 'آگهی کاری یا متفرقه‌ای که کاربر ثبت کرده و هنوز در سایت نیست.',
  },
  {
    key: 'contentReports',
    to: ROUTES.contentReports,
    label: 'گزارش تخلف',
    hint: 'کاربران خبر یا آگهی‌ای را مشکل‌دار گزارش کرده‌اند.',
  },
  {
    key: 'pendingNews',
    to: ROUTES.newsReview,
    label: 'خبر خودکار',
    hint: 'خبرهایی که ابزار خودکار ترجمه کرده و منتظر تأیید یا رد شماست.',
  },
  {
    key: 'failedEmails',
    to: ROUTES.notifications,
    label: 'ایمیل ارسال‌نشده',
    hint: 'ایمیل‌هایی که به کاربر نرسیده‌اند؛ می‌توانید دوباره بفرستید.',
  },
]

/** شمارش هر مسیر برای نشان منو؛ مسیر بدون کار منتظر صفر است. */
export function attentionCountFor(counts: AttentionCounts | undefined, to: string): number {
  if (!counts) return 0
  const item = ATTENTION_ITEMS.find((entry) => entry.to === to)
  return item ? (counts[item.key] ?? 0) : 0
}
