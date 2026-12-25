import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Outlet } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/pages/LoginPage/LoginPage', () => ({ default: () => <div>صفحه ورود</div> }))
vi.mock('@/pages/DashboardPage/DashboardPage', () => ({ default: () => <div>صفحه داشبورد</div> }))
vi.mock('@/pages/AdRequestsPage/AdRequestsPage', () => ({ default: () => <div>درخواست‌ها</div> }))
vi.mock('@/pages/ListingsPage/ListingsPage', () => ({ default: () => <div>آگهی کاربران</div> }))
vi.mock('@/pages/ContentReportsPage/ContentReportsPage', () => ({ default: () => <div>گزارش تخلف</div> }))
vi.mock('@/pages/NewsPage/NewsPage', () => ({ default: () => <div>اخبار</div> }))
vi.mock('@/pages/JobsPage/JobsPage', () => ({ default: () => <div>کاری</div> }))
vi.mock('@/pages/ClassifiedsPage/ClassifiedsPage', () => ({ default: () => <div>متفرقه</div> }))
vi.mock('@/pages/AdsPage/AdsPage', () => ({ default: () => <div>تبلیغات</div> }))
vi.mock('@/pages/AdvertisersPage/AdvertisersPage', () => ({ default: () => <div>آگهی‌دهنده</div> }))
vi.mock('@/pages/BusinessesPage/BusinessesPage', () => ({ default: () => <div>کسب‌وکار</div> }))
vi.mock('@/pages/PlacementsPage/PlacementsPage', () => ({ default: () => <div>جایگاه</div> }))
vi.mock('@/pages/TeamPage/TeamPage', () => ({ default: () => <div>تیم</div> }))
vi.mock('@/pages/AuditPage/AuditPage', () => ({ default: () => <div>تاریخچه</div> }))
vi.mock('@/pages/OutboxPage/OutboxPage', () => ({ default: () => <div>صندوق</div> }))
vi.mock('@/pages/PushPage/PushPage', () => ({ default: () => <div>صفحه پوش</div> }))
vi.mock('@/pages/ReportsPage/ReportsPage', () => ({ default: () => <div>گزارش</div> }))
vi.mock('@/pages/SearchGapsPage/SearchGapsPage', () => ({ default: () => <div>شکاف</div> }))
vi.mock('@/pages/NewsReviewPage/NewsReviewPage', () => ({ default: () => <div>بازبینی خبر</div> }))
vi.mock('@/pages/IngestClientsPage/IngestClientsPage', () => ({ default: () => <div>کلاینت‌های ورودی</div> }))
vi.mock('@/pages/AppConfigPage/AppConfigPage', () => ({ default: () => <div>نسخه اپلیکیشن</div> }))
vi.mock('@/pages/NotFoundPage/NotFoundPage', () => ({ default: () => <div>پیدا نشد</div> }))

vi.mock('@/components/ErrorBoundary/ErrorBoundary', () => ({
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/AdminLayout/AdminLayout', () => ({
  default: () => <div>پوسته<Outlet /></div>,
}))
vi.mock('@/components/RequireAdmin/RequireAdmin', () => ({
  default: ({ children }: { children: React.ReactNode; path: string }) => <>{children}</>,
}))
vi.mock('@/components/PageLoader/PageLoader', () => ({
  default: ({ label }: { label: string }) => <div>{label}</div>,
}))

import App from '@/App'

describe('App routes', () => {
  it('مسیرهای اصلی را به صفحات تنبل وصل می‌کند', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText('صفحه داشبورد')).toBeInTheDocument())

    const routes: Array<[string, string]> = [
      ['/login', 'صفحه ورود'],
      ['/ad-requests', 'درخواست‌ها'],
      ['/listings', 'آگهی کاربران'],
      ['/content-reports', 'گزارش تخلف'],
      ['/news', 'اخبار'],
      ['/jobs', 'کاری'],
      ['/classifieds', 'متفرقه'],
      ['/ads', 'تبلیغات'],
      ['/advertisers', 'آگهی‌دهنده'],
      ['/businesses', 'کسب‌وکار'],
      ['/placements', 'جایگاه'],
      ['/team', 'تیم'],
      ['/audit', 'تاریخچه'],
      ['/notifications', 'صندوق'],
      ['/push', 'صفحه پوش'],
      ['/reports', 'گزارش'],
      ['/search-gaps', 'شکاف'],
      ['/news-review', 'بازبینی خبر'],
      ['/ingest-clients', 'کلاینت‌های ورودی'],
      ['/app-config', 'نسخه اپلیکیشن'],
    ]
    for (const [path, text] of routes) {
      const { unmount } = render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
      await waitFor(() => expect(screen.getByText(text)).toBeInTheDocument())
      unmount()
    }
  }, 20000)

  it('مسیر ناشناس صفحهٔ ۴۰۴ را نشان می‌دهد', async () => {
    render(<MemoryRouter initialEntries={['/unknown']}><App /></MemoryRouter>)
    await waitFor(() => expect(screen.getByText('پیدا نشد')).toBeInTheDocument())
  })
})
