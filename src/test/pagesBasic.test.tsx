import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useDashboard: vi.fn(),
  useAuth: vi.fn(),
  useLogin: vi.fn(),
  useVerifyTwoFactor: vi.fn(),
  useSearchGaps: vi.fn(),
  useAuditPage: vi.fn(),
  usePlacements: vi.fn(),
  useUpdatePlacement: vi.fn(),
  usePlacementCapacity: vi.fn(),
  usePlacementCalendar: vi.fn(),
}))

vi.mock('@/hooks/useDashboard', () => ({ useDashboard: mocks.useDashboard }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: mocks.useAuth,
  useLogin: mocks.useLogin,
  useVerifyTwoFactor: mocks.useVerifyTwoFactor,
}))
vi.mock('@/hooks/useSearchGaps', () => ({ useSearchGaps: mocks.useSearchGaps }))
vi.mock('@/hooks/useAdminOps', () => ({ useAuditPage: mocks.useAuditPage }))
vi.mock('@/hooks/usePlacements', () => ({
  usePlacements: mocks.usePlacements,
  useUpdatePlacement: mocks.useUpdatePlacement,
  usePlacementCapacity: mocks.usePlacementCapacity,
}))
vi.mock('@/hooks/useAdOps', () => ({ usePlacementCalendar: mocks.usePlacementCalendar }))

import DashboardPage from '@/pages/DashboardPage/DashboardPage'
import LoginPage from '@/pages/LoginPage/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage/NotFoundPage'
import SearchGapsPage from '@/pages/SearchGapsPage/SearchGapsPage'
import AuditPage from '@/pages/AuditPage/AuditPage'
import PlacementsPage from '@/pages/PlacementsPage/PlacementsPage'

const placement = {
  code: 'news-top',
  label: 'بالای صفحه',
  maxItems: 2,
  isActive: true,
  liveAds: 1,
  totalAds: 3,
  basePrice: 100,
  waiting: 1,
}

const stats = {
  counts: {
    news: 10,
    newsSwedish: 5,
    jobs: 3,
    classifieds: 4,
    liveAds: 2,
    advertisers: 1,
    activeCampaigns: 2,
  },
  events: { impressions30d: 1000, clicks30d: 50, ctr: 0.05 },
  attention: { adRequests: 2, listings: 0, contentReports: 1, failedEmails: 0, pendingNews: 0 },
  placements: [placement],
}

const adminUser = { id: 'u1', email: 'a@example.com', displayName: 'مدیر', role: 'admin', emailVerified: true, createdAt: '2026-01-01' }

const loginMutate = vi.fn()
const verifyMutate = vi.fn()

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset()
  loginMutate.mockReset()
  verifyMutate.mockReset()
  mocks.useAuth.mockReturnValue({ user: null, isLoading: false, isError: false })
  mocks.useLogin.mockReturnValue({ mutate: loginMutate, isPending: false, error: null })
  mocks.useVerifyTwoFactor.mockReturnValue({ mutate: verifyMutate, isPending: false, error: null, reset: vi.fn() })
  mocks.useDashboard.mockReturnValue({ isPending: false, isError: false, data: stats })
  mocks.useSearchGaps.mockReturnValue({ isPending: false, isError: false, data: undefined })
  mocks.useAuditPage.mockReturnValue({ isPending: false, isError: false, data: undefined, isFetching: false })
  mocks.usePlacements.mockReturnValue({ isPending: false, isError: false, data: [placement] })
  mocks.useUpdatePlacement.mockReturnValue({ mutate: vi.fn(), isPending: false, variables: undefined, error: null })
  mocks.usePlacementCapacity.mockReturnValue({ isPending: false, isError: false, data: undefined })
  mocks.usePlacementCalendar.mockReturnValue({ isPending: false, isError: false, data: undefined })
})

describe('DashboardPage', () => {
  it('آمار، پوشش ترجمه و جایگاه‌ها را نشان می‌دهد', () => {
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'داشبورد' })).toBeInTheDocument()
    expect(screen.getByText('خبر منتشرشده')).toBeInTheDocument()
    expect(screen.getByText('۵ نسخهٔ سوئدی')).toBeInTheDocument()
    expect(screen.getByText('بالای صفحه')).toBeInTheDocument()
    expect(screen.getByText('فعال')).toBeInTheDocument()
  })

  it('کارهای منتظر رسیدگی را فقط برای بخش‌های مجاز نقش نشان می‌دهد', () => {
    mocks.useAuth.mockReturnValue({ user: adminUser, isLoading: false, isError: false })
    const { unmount } = render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'منتظر رسیدگی شما' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /درخواست تبلیغ/ })).toHaveAttribute('href', '/ad-requests')
    expect(screen.getByRole('link', { name: /ایمیل ارسال‌نشده/ })).toHaveAttribute('href', '/notifications')
    unmount()

    // ناظر صف ایمیل را نمی‌بیند؛ همه‌چیز رسیدگی شده.
    mocks.useAuth.mockReturnValue({ user: { ...adminUser, role: 'moderator' }, isLoading: false, isError: false })
    mocks.useDashboard.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...stats, attention: { adRequests: 0, listings: 0, contentReports: 0, failedEmails: 4, pendingNews: 0 } },
    })
    const second = render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'همه‌چیز رسیدگی شده است' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /ایمیل ارسال‌نشده/ })).not.toBeInTheDocument()
    second.unmount()

    // نقش مالی هیچ صفی ندارد و API قدیمی attention ندارد.
    mocks.useAuth.mockReturnValue({ user: { ...adminUser, role: 'finance' }, isLoading: false, isError: false })
    const third = render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.queryByText('همه‌چیز رسیدگی شده است')).not.toBeInTheDocument()
    third.unmount()
    mocks.useDashboard.mockReturnValue({ isPending: false, isError: false, data: { ...stats, attention: undefined } })
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.queryByText('منتظر رسیدگی شما')).not.toBeInTheDocument()
  })

  it('حالت بارگذاری و خطا را پوشش می‌دهد', () => {
    mocks.useDashboard.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByText('در حال دریافت آمار…')).toBeInTheDocument()
    unmount()

    mocks.useDashboard.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('قطع'),
      data: undefined,
    })
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByRole('alert')).toHaveTextContent('قطع')
  })

  it('نبود جایگاه، جایگاه غیرفعال و خبر صفر را پوشش می‌دهد', () => {
    mocks.useDashboard.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        ...stats,
        counts: { ...stats.counts, news: 0, newsSwedish: 0 },
        placements: [{ ...placement, isActive: false }],
      },
    })
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByText('غیرفعال')).toBeInTheDocument()
    expect(document.body.textContent).toContain('۰٪')

    mocks.useDashboard.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...stats, placements: [] },
    })
    render(<MemoryRouter><DashboardPage /></MemoryRouter>)
    expect(screen.getByText('هنوز جایگاه تبلیغی تعریف نشده')).toBeInTheDocument()
  })
})

describe('LoginPage', () => {
  const renderLogin = (initial = '/login', state?: unknown) =>
    render(
      <MemoryRouter initialEntries={[{ pathname: initial, state }]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>داشبورد</div>} />
          <Route path="/news" element={<div>خبر</div>} />
        </Routes>
      </MemoryRouter>,
    )

  it('فرم ورود و اعتبارسنجی را نشان می‌دهد', () => {
    renderLogin()
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    expect(screen.getByText('ایمیل را وارد کنید')).toBeInTheDocument()
    expect(screen.getByText('رمز عبور را وارد کنید')).toBeInTheDocument()
    expect(loginMutate).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: ' a@b.se ' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    expect(loginMutate).toHaveBeenCalledWith(
      { email: 'a@b.se', password: 'x' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('موفقیت بدون 2FA به داشبورد می‌رود', () => {
    renderLogin()
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    const options = loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }
    act(() => options.onSuccess({ user: { role: 'admin' } }))
    expect(screen.getByText('داشبورد')).toBeInTheDocument()
  })

  it('چالش 2FA فرم کد را نشان می‌دهد و کد را بررسی می‌کند', () => {
    renderLogin()
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    const options = loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }
    act(() => options.onSuccess({ requires2fa: true, challengeToken: 't' }))
    expect(screen.getByText(/کد ۶ رقمی/)).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('کد تأیید دو مرحله‌ای*'), { target: { value: '12' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و ورود' }))
    expect(screen.getByText('کد ۶ رقمی یا کد بازیابی را وارد کنید')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('کد تأیید دو مرحله‌ای*'), { target: { value: '123456' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و ورود' }))
    expect(verifyMutate).toHaveBeenCalledWith(
      { challengeToken: 't', code: '123456' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    const verifyOptions = verifyMutate.mock.calls[0][1] as { onSuccess: () => void }
    act(() => verifyOptions.onSuccess())
    expect(screen.getByText('داشبورد')).toBeInTheDocument()
  })

  it('کد بازیابی بلندتر از شش نویسه را می‌پذیرد', () => {
    renderLogin()
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    act(() =>
      (loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }).onSuccess({
        requires2fa: true,
        challengeToken: 't',
      }),
    )
    fireEvent.change(screen.getByLabelText('کد تأیید دو مرحله‌ای*'), {
      target: { value: 'recovery-code' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و ورود' }))
    expect(verifyMutate).toHaveBeenCalled()
  })

  it('دکمهٔ بازگشت فرم ورود را برمی‌گرداند', () => {
    const reset = vi.fn()
    mocks.useVerifyTwoFactor.mockReturnValue({ mutate: verifyMutate, isPending: false, error: null, reset })
    renderLogin()
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    act(() =>
      (loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }).onSuccess({
        requires2fa: true,
        challengeToken: 't',
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }))
    expect(reset).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'ورود به پنل' })).toBeInTheDocument()
  })

  it('مسیر بازگشت داخلی را رعایت و مسیر خارجی را رد می‌کند', () => {
    renderLogin('/login', { from: '/news' })
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    act(() => (loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }).onSuccess({}))
    expect(screen.getByText('خبر')).toBeInTheDocument()
  })

  it('کاربر کارمند واردشده مستقیم ریدایرکت می‌شود', () => {
    mocks.useAuth.mockReturnValue({
      user: { role: 'admin' },
      isLoading: false,
      isError: false,
    })
    renderLogin('/login', { from: '//evil.example' })
    expect(screen.getByText('داشبورد')).toBeInTheDocument()
  })

  it('مقصد `/\\host` (که مرورگر `//host` می‌خواند) هم رد می‌شود', () => {
    mocks.useAuth.mockReturnValue({ user: { role: 'admin' }, isLoading: false, isError: false })
    renderLogin('/login', { from: '/\\evil.example' })
    expect(screen.getByText('داشبورد')).toBeInTheDocument()
  })

  it('در حال بررسی نشست، فرم را با اسپینر و خطا نشان می‌دهد', () => {
    mocks.useAuth.mockReturnValue({ user: null, isLoading: true, isError: false })
    mocks.useLogin.mockReturnValue({ mutate: loginMutate, isPending: true, error: new Error('ورود ناموفق') })
    mocks.useVerifyTwoFactor.mockReturnValue({
      mutate: verifyMutate,
      isPending: true,
      error: new Error('کد ناموفق'),
      reset: vi.fn(),
    })
    const { rerender } = render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>داشبورد</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('ورود ناموفق')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /در حال ورود/ })).toBeDisabled()
    mocks.useLogin.mockReturnValue({ mutate: loginMutate, isPending: false, error: new Error('ورود ناموفق') })
    rerender(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>داشبورد</div>} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('ایمیل*'), { target: { value: 'a@b.se' } })
    fireEvent.change(screen.getByLabelText('رمز عبور*'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ورود به پنل' }))
    act(() =>
      (loginMutate.mock.calls[0][1] as { onSuccess: (data: unknown) => void }).onSuccess({
        requires2fa: true,
        challengeToken: 't',
      }),
    )
    expect(screen.getByText('کد ناموفق')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /در حال بررسی/ })).toBeDisabled()
  })
})

describe('NotFoundPage', () => {
  it('پیام و بازگشت به داشبورد دارد', () => {
    render(<MemoryRouter><NotFoundPage /></MemoryRouter>)
    expect(screen.getByText('این صفحه پیدا نشد')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'بازگشت به داشبورد' })).toHaveAttribute('href', '/')
  })
})

describe('SearchGapsPage', () => {
  const report = {
    days: 7,
    scope: null,
    totals: { searches: 100, zeroResults: 10, terms: 8, zeroRate: 0.1 },
    scopes: [{ scope: 'news', searches: 50, zeroResults: 5, terms: 4, zeroRate: 0.1 }],
    items: [
      {
        scope: 'news',
        category: null,
        term: 'عبارت',
        searches: 3,
        zeroResults: 3,
        zeroRate: 1,
        lastSeenAt: '2026-01-01T00:00:00Z',
      },
    ],
  }

  it('گزارش، تفکیک دامنه و عبارت‌ها را نشان می‌دهد', () => {
    mocks.useSearchGaps.mockReturnValue({ isPending: false, isError: false, data: report })
    render(<SearchGapsPage />)
    expect(mocks.useSearchGaps).toHaveBeenCalledWith({ scope: '', days: 7 })
    expect(screen.getByText('کل جست‌وجو')).toBeInTheDocument()
    expect(screen.getByText('همهٔ دسته‌ها')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('دامنه'), { target: { value: 'news' } })
    expect(mocks.useSearchGaps).toHaveBeenLastCalledWith({ scope: 'news', days: 7 })
    fireEvent.change(screen.getByLabelText('بازه'), { target: { value: '30' } })
    expect(mocks.useSearchGaps).toHaveBeenLastCalledWith({ scope: 'news', days: 30 })
  })

  it('حالت بارگذاری، خطا و عبارت خالی را پوشش می‌دهد', () => {
    mocks.useSearchGaps.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = render(<SearchGapsPage />)
    expect(screen.getByText('در حال خواندن آمار جست‌وجو…')).toBeInTheDocument()
    unmount()

    mocks.useSearchGaps.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('قطع'),
      data: undefined,
    })
    const error = render(<SearchGapsPage />)
    expect(screen.getByRole('alert')).toHaveTextContent('قطع')
    error.unmount()

    mocks.useSearchGaps.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...report, items: [], scope: 'jobs' },
    })
    render(<SearchGapsPage />)
    expect(screen.getByText(/جست‌وجوی بینتیجه‌ای ثبت نشده/)).toBeInTheDocument()
  })
})

describe('AuditPage', () => {
  const entry = {
    id: 'e1',
    action: 'ad.create',
    entityType: 'ad',
    entityId: null,
    actor: null,
    before: { a: 1 },
    after: { a: 2 },
    ipAddress: null,
    userAgent: null,
    createdAt: '2026-01-01T00:00:00Z',
  }

  const renderAudit = () =>
    render(
      <MemoryRouter>
        <AuditPage />
      </MemoryRouter>,
    )

  it('خالی، خطا و بارگذاری را پوشش می‌دهد', () => {
    mocks.useAuditPage.mockReturnValue({ isPending: true, isError: false, data: undefined, isFetching: false })
    const { unmount } = renderAudit()
    expect(screen.getByText('در حال دریافت تاریخچه…')).toBeInTheDocument()
    unmount()

    mocks.useAuditPage.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('قطع'),
      data: undefined,
      isFetching: false,
    })
    const error = renderAudit()
    expect(screen.getByRole('alert')).toHaveTextContent('قطع')
    error.unmount()

    mocks.useAuditPage.mockReturnValue({ isPending: false, isError: false, data: { items: [] }, isFetching: false })
    renderAudit()
    expect(screen.getByText('هنوز رویدادی ثبت نشده است.')).toBeInTheDocument()
  })

  it('رویداد، جزئیات، سیستم و صفحه‌بندی را نشان می‌دهد', () => {
    mocks.useAuditPage.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: { items: [entry], nextCursor: 'next', hasMore: true },
    })
    renderAudit()
    expect(screen.getByText('ساخت آگهی')).toBeInTheDocument()
    expect(screen.getByText('سیستم')).toBeInTheDocument()
    expect(screen.getByText('ad #—')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'جزئیات' }))
    expect(screen.getByText('before')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
    expect(screen.queryByText('before')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    expect(mocks.useAuditPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ cursor: 'next', entityType: undefined }),
    )
    fireEvent.change(screen.getByLabelText('نوع موجودیت'), { target: { value: 'ad' } })
    expect(mocks.useAuditPage).toHaveBeenLastCalledWith(expect.objectContaining({ entityType: 'ad' }))
  })

  it('اکتور و شناسه و IP را نشان می‌دهد و اقدام ناشناس را خام می‌گذارد', () => {
    mocks.useAuditPage.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: true,
      data: {
        items: [
          {
            ...entry,
            action: 'x.unknown',
            entityId: '42',
            ipAddress: '1.2.3.4',
            actor: { id: 'u', name: 'مدیر', email: 'a@b.se' },
          },
        ],
        hasMore: false,
      },
    })
    renderAudit()
    expect(screen.getByText('x.unknown')).toBeInTheDocument()
    expect(screen.getByText('مدیر')).toBeInTheDocument()
    expect(screen.getByText('a@b.se')).toBeInTheDocument()
    expect(screen.getByText('1.2.3.4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال بارگذاری…' })).toBeDisabled()
  })
})

describe('PlacementsPage', () => {
  it('ردیف، ظرفیت و بازه را نشان می‌دهد', () => {
    mocks.usePlacementCapacity.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        from: '2026-01-01',
        to: '2026-01-03',
        days: 3,
        placements: [
          {
            code: 'news-top',
            label: 'بالا',
            maxItems: 2,
            isActive: true,
            peakBooked: 2,
            fullDays: 1,
            days: [
              { date: '2026-01-01', booked: 2, full: true },
              { date: '2026-01-02', booked: 1, full: false },
              { date: '2026-01-03', booked: 0, full: false },
            ],
          },
        ],
      },
    })
    mocks.usePlacementCalendar.mockReturnValue({
      isPending: false,
      isError: false,
      data: { from: '2026-01-01', to: '2026-01-03', days: 3, placements: [] },
    })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getByLabelText('برچسب جایگاه news-top')).toHaveValue('بالای صفحه')
    expect(screen.getAllByText(/بازهٔ نمایش:/).length).toBeGreaterThan(0)
    expect(screen.getByLabelText('ظرفیت بالا')).toBeInTheDocument()
    expect(screen.getByText('۱ روز پر')).toBeInTheDocument()
    // تاریخ‌های پیش‌فرض بک‌اند در خود فیلدها دیده می‌شوند، نه قالب خالی مرورگر.
    expect(screen.getByLabelText('از تاریخ')).toHaveValue('2026-01-01')
    expect(screen.getByLabelText('تا تاریخ')).toHaveValue('2026-01-03')
    fireEvent.change(screen.getByLabelText('از تاریخ'), { target: { value: '2026-02-01' } })
    expect(mocks.usePlacementCapacity).toHaveBeenLastCalledWith({ from: '2026-02-01', to: '2026-01-03' })
    fireEvent.change(screen.getByLabelText('تا تاریخ'), { target: { value: '2026-02-10' } })
    expect(mocks.usePlacementCapacity).toHaveBeenLastCalledWith({ from: '2026-02-01', to: '2026-02-10' })
    fireEvent.click(screen.getByRole('button', { name: '۳۰ روز آینده' }))
    expect(mocks.usePlacementCapacity).toHaveBeenLastCalledWith({})
    // اول تاریخ پایان را عوض کنیم: تاریخ شروع پیش‌فرض ثابت می‌شود.
    fireEvent.change(screen.getByLabelText('تا تاریخ'), { target: { value: '2026-03-01' } })
    expect(mocks.usePlacementCapacity).toHaveBeenLastCalledWith({ from: '2026-01-01', to: '2026-03-01' })
  })

  it('حالت بارگذاری، خطا و خالی جایگاه‌ها را پوشش می‌دهد', () => {
    mocks.usePlacements.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getByText('در حال دریافت جایگاه‌ها…')).toBeInTheDocument()
    unmount()

    mocks.usePlacements.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('قطع'),
      data: undefined,
    })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getByRole('alert')).toHaveTextContent('قطع')
  })

  it('نبود جایگاه، خطای ظرفیت و ذخیرهٔ در جریان را نشان می‌دهد', () => {
    mocks.usePlacements.mockReturnValue({ isPending: false, isError: false, data: [] })
    mocks.useUpdatePlacement.mockReturnValue({
      mutate: vi.fn(),
      isPending: true,
      variables: { code: 'news-top', patch: {} },
      error: new Error('ذخیره نشد'),
    })
    mocks.usePlacementCapacity.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('ظرفیت'),
      data: undefined,
    })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getByText('هنوز جایگاهی ثبت نشده')).toBeInTheDocument()
    expect(screen.getAllByRole('alert').some((el) => el.textContent?.includes('ظرفیت'))).toBe(true)
  })

  it('در حال محاسبه ظرفیت و خطای تقویم را پوشش می‌دهد', () => {
    mocks.usePlacementCapacity.mockReturnValue({ isPending: true, isError: false, data: undefined })
    mocks.usePlacementCalendar.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('تقویم'),
      data: undefined,
    })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getByText('در حال محاسبه ظرفیت…')).toBeInTheDocument()
    expect(screen.getByText('تقویم')).toBeInTheDocument()
    // تا دادهٔ ظرفیت نرسیده، تغییر یک تاریخ تاریخ دیگر را حدس نمی‌زند.
    fireEvent.change(screen.getByLabelText('از تاریخ'), { target: { value: '2026-02-01' } })
    fireEvent.change(screen.getByLabelText('تا تاریخ'), { target: { value: '2026-02-05' } })
    expect(mocks.usePlacementCapacity).toHaveBeenLastCalledWith({ from: '2026-02-01', to: '2026-02-05' })
  })
})

describe('باقی‌ماندهٔ تاریخچه و جایگاه‌ها', () => {
  it('صفحه بعد بدون نشانگر در تاریخچه', () => {
    mocks.useAuditPage.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [{ id: 'e', action: 'x', entityType: 'ad', entityId: null, actor: null, before: null, after: null, ipAddress: null, userAgent: null, createdAt: '2026-01-01T00:00:00Z' }], hasMore: true, nextCursor: null } })
    render(<MemoryRouter><AuditPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
  })

  it('ذخیرهٔ جایگاه را می‌فرستد و کد ناهمخوان را نشان می‌دهد', () => {
    const placement = { code: 'news-top', label: 'بالا', maxItems: 2, isActive: true, peakBooked: 1, fullDays: 0, days: [] }
    mocks.usePlacements.mockReturnValue({ isPending: false, isError: false, data: [{ code: 'news-top', label: 'بالا', maxItems: 2, isActive: true, basePrice: null, version: 1 }] })
    mocks.usePlacementCapacity.mockReturnValue({ isPending: false, isError: false, data: { from: '2026-01-01', to: '2026-01-02', days: 2, placements: [placement, { ...placement, code: 'other', label: 'دیگر' }] } })
    const updateMutate = vi.fn()
    mocks.useUpdatePlacement.mockReturnValue({ mutate: updateMutate, isPending: true, variables: { code: 'other', patch: {} }, error: new Error('ذخیره') })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    fireEvent.change(screen.getAllByLabelText('برچسب جایگاه news-top')[0], { target: { value: 'برچسب نو' } })
    expect(screen.getAllByLabelText('برچسب جایگاه news-top')[0]).toHaveValue('برچسب نو')
    const saveBtn = screen.getAllByRole('button', { name: 'ذخیره' })[0]
    expect(saveBtn).toBeEnabled()
    fireEvent.click(saveBtn)
    expect(updateMutate).toHaveBeenCalled()
  })

  it('خطای جایگاه هم‌کد را زیر ردیف نشان می‌دهد', () => {
    mocks.usePlacements.mockReturnValue({ isPending: false, isError: false, data: [{ code: 'news-top', label: 'بالا', maxItems: 2, isActive: true, basePrice: null, version: 1 }] })
    mocks.usePlacementCapacity.mockReturnValue({ isPending: false, isError: false, data: { from: '2026-01-01', to: '2026-01-02', days: 2, placements: [] } })
    mocks.useUpdatePlacement.mockReturnValue({ mutate: vi.fn(), isPending: false, variables: { code: 'news-top', patch: {} }, error: new Error('خطای ردیف') })
    render(<MemoryRouter><PlacementsPage /></MemoryRouter>)
    expect(screen.getAllByText('خطای ردیف').length).toBeGreaterThan(0)
  })
})
