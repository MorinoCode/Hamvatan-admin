import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import AdminLayout from '@/components/AdminLayout/AdminLayout'
import ErrorBoundary from '@/components/ErrorBoundary/ErrorBoundary'
import PageLoader from '@/components/PageLoader/PageLoader'
import RequireAdmin from '@/components/RequireAdmin/RequireAdmin'
import { ROUTE_PATTERNS } from '@/config/routes'

// هر صفحه چانک جدا دارد؛ سمت پنل تعداد صفحه‌ها کم است ولی الگوی سایت حفظ می‌شود.
const LoginPage = lazy(() => import('@/pages/LoginPage/LoginPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage/DashboardPage'))
const AdRequestsPage = lazy(() => import('@/pages/AdRequestsPage/AdRequestsPage'))
const ListingsPage = lazy(() => import('@/pages/ListingsPage/ListingsPage'))
const ContentReportsPage = lazy(() => import('@/pages/ContentReportsPage/ContentReportsPage'))
const NewsReviewPage = lazy(() => import('@/pages/NewsReviewPage/NewsReviewPage'))
const IngestClientsPage = lazy(() => import('@/pages/IngestClientsPage/IngestClientsPage'))
const NewsPage = lazy(() => import('@/pages/NewsPage/NewsPage'))
const JobsPage = lazy(() => import('@/pages/JobsPage/JobsPage'))
const ClassifiedsPage = lazy(() => import('@/pages/ClassifiedsPage/ClassifiedsPage'))
const AdsPage = lazy(() => import('@/pages/AdsPage/AdsPage'))
const AdvertisersPage = lazy(() => import('@/pages/AdvertisersPage/AdvertisersPage'))
const BusinessesPage = lazy(() => import('@/pages/BusinessesPage/BusinessesPage'))
const PlacementsPage = lazy(() => import('@/pages/PlacementsPage/PlacementsPage'))
const TeamPage = lazy(() => import('@/pages/TeamPage/TeamPage'))
const AuditPage = lazy(() => import('@/pages/AuditPage/AuditPage'))
const OutboxPage = lazy(() => import('@/pages/OutboxPage/OutboxPage'))
const PushPage = lazy(() => import('@/pages/PushPage/PushPage'))
const AppConfigPage = lazy(() => import('@/pages/AppConfigPage/AppConfigPage'))
const ReportsPage = lazy(() => import('@/pages/ReportsPage/ReportsPage'))
const SearchGapsPage = lazy(() => import('@/pages/SearchGapsPage/SearchGapsPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage/NotFoundPage'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader label="در حال بارگذاری پنل…" />}>
        <Routes>
          <Route path={ROUTE_PATTERNS.login} element={<LoginPage />} />

          <Route
            element={
              <RequireAdmin path={ROUTE_PATTERNS.dashboard}>
                <AdminLayout />
              </RequireAdmin>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route
              path={ROUTE_PATTERNS.adRequests}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.adRequests}>
                  <AdRequestsPage />
                </RequireAdmin>
              }
            />
            {/* صف آگهی‌های کاربر؛ برای ناظر هم باز است (config/access). */}
            <Route
              path={ROUTE_PATTERNS.listings}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.listings}>
                  <ListingsPage />
                </RequireAdmin>
              }
            />
            {/* صف گزارش تخلف هم برای ناظر باز است. */}
            <Route
              path={ROUTE_PATTERNS.contentReports}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.contentReports}>
                  <ContentReportsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.news}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.news}>
                  <NewsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.jobs}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.jobs}>
                  <JobsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.classifieds}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.classifieds}>
                  <ClassifiedsPage />
                </RequireAdmin>
              }
            />
            {/* مسیرهای فقط‌مدیر؛ فهرست در config/access.ts است و تست دارد. */}
            <Route
              path={ROUTE_PATTERNS.ads}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.ads}>
                  <AdsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.advertisers}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.advertisers}>
                  <AdvertisersPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.businesses}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.businesses}>
                  <BusinessesPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.placements}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.placements}>
                  <PlacementsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.team}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.team}>
                  <TeamPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.audit}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.audit}>
                  <AuditPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.notifications}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.notifications}>
                  <OutboxPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.push}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.push}>
                  <PushPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.appConfig}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.appConfig}>
                  <AppConfigPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.reports}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.reports}>
                  <ReportsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.searchGaps}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.searchGaps}>
                  <SearchGapsPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.newsReview}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.newsReview}>
                  <NewsReviewPage />
                </RequireAdmin>
              }
            />
            <Route
              path={ROUTE_PATTERNS.ingestClients}
              element={
                <RequireAdmin path={ROUTE_PATTERNS.ingestClients}>
                  <IngestClientsPage />
                </RequireAdmin>
              }
            />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
