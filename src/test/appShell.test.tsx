import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLogout: vi.fn(),
  useTwoFactorRequired: vi.fn(),
}))
const search = vi.hoisted(() => ({ useAdminSearch: vi.fn() }))
const dashboard = vi.hoisted(() => ({ useDashboard: vi.fn() }))

vi.mock('@/hooks/useAuth', () => auth)
vi.mock('@/hooks/useAdOps', () => search)
vi.mock('@/hooks/useDashboard', () => dashboard)

import AdminLayout from '@/components/AdminLayout/AdminLayout'
import RequireAdmin from '@/components/RequireAdmin/RequireAdmin'
import Sidebar from '@/components/Sidebar/Sidebar'
import Topbar from '@/components/Topbar/Topbar'

const admin = {
  id: 'u1',
  email: 'admin@example.com',
  displayName: 'مدیر',
  role: 'admin',
  emailVerified: true,
  createdAt: '2026-01-01',
}

const logoutMutate = vi.fn()

beforeEach(() => {
  logoutMutate.mockReset()
  auth.useAuth.mockReturnValue({ user: admin, isLoading: false, isError: false })
  auth.useLogout.mockReturnValue({ mutate: logoutMutate, isPending: false })
  auth.useTwoFactorRequired.mockReturnValue(false)
  search.useAdminSearch.mockReturnValue({ data: undefined, isPending: false })
  dashboard.useDashboard.mockReturnValue({ data: undefined })
})

describe('Sidebar', () => {
  it('عدد کارهای منتظر رسیدگی را کنار هر مسیر مرتبط نشان می‌دهد', () => {
    dashboard.useDashboard.mockReturnValue({
      data: { attention: { adRequests: 3, listings: 0, contentReports: 2, failedEmails: 1, pendingNews: 0 } },
    })
    render(<MemoryRouter initialEntries={['/ad-requests']}><Sidebar /></MemoryRouter>)
    expect(screen.getByLabelText('3 مورد منتظر رسیدگی')).toHaveTextContent('۳')
    expect(screen.getByLabelText('2 مورد منتظر رسیدگی')).toHaveTextContent('۲')
    expect(screen.getByLabelText('1 مورد منتظر رسیدگی')).toHaveTextContent('۱')
    expect(screen.getByRole('link', { name: /درخواست‌های تبلیغ/ })).toHaveClass('is-active')
  })

  it('برای مدیر داشبورد و همهٔ مسیرها را در دسته‌های مفهومی بدون آیکون نشان می‌دهد', () => {
    const { container } = render(<MemoryRouter><Sidebar /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'داشبورد' })).toHaveAttribute('href', '/')
    expect(screen.getByText('صف‌های بررسی')).toBeInTheDocument()
    expect(screen.getByText('محتوا')).toBeInTheDocument()
    expect(screen.getByText('تبلیغات')).toBeInTheDocument()
    expect(screen.getByText('اطلاع‌رسانی و اپ')).toBeInTheDocument()
    expect(screen.getByText('سیستم')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'آگهی‌های کاربران' })).toHaveAttribute('href', '/listings')
    expect(screen.getByRole('link', { name: 'اخبار' })).toHaveAttribute('href', '/news')
    expect(screen.getByRole('link', { name: 'بنرها' })).toHaveAttribute('href', '/ads')
    expect(screen.getByRole('link', { name: 'تیم و امنیت' })).toHaveAttribute('href', '/team')
    expect(screen.getByText('Hamvatan.se')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'مشاهده سایت' })).toHaveAttribute(
      'href',
      'http://localhost:5180',
    )
    expect(container.querySelector('svg')).toBeNull()
  })

  it('برای ناظر فقط داشبورد و صف‌های بررسی مجاز می‌ماند', () => {
    auth.useAuth.mockReturnValue({ user: { ...admin, role: 'moderator' }, isLoading: false, isError: false })
    render(<MemoryRouter><Sidebar /></MemoryRouter>)
    expect(document.querySelector('a[href="/ads"]')).toBeNull()
    expect(screen.getByText('صف‌های بررسی')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'آگهی‌های کاربران' })).toBeInTheDocument()
    expect(screen.queryByText('سیستم')).not.toBeInTheDocument()
  })

  it('برای مهمان فقط لینک سایت می‌ماند', () => {
    auth.useAuth.mockReturnValue({ user: null, isLoading: false, isError: false })
    render(<MemoryRouter><Sidebar /></MemoryRouter>)
    expect(screen.queryAllByRole('link')).toHaveLength(1)
  })

  it('برای نقش مالی فقط داشبورد و آمار تبلیغات نشان داده می‌شود', () => {
    auth.useAuth.mockReturnValue({ user: { ...admin, role: 'finance' }, isLoading: false, isError: false })
    render(<MemoryRouter initialEntries={['/reports']}><Sidebar /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'آمار تبلیغات' })).toHaveAttribute('href', '/reports')
    expect(screen.getByRole('link', { name: 'آمار تبلیغات' })).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('سیستم')).not.toBeInTheDocument()
  })
})

describe('Topbar', () => {
  it('عنوان صفحهٔ جاری و اطلاعات کاربر را نشان می‌دهد', () => {
    render(
      <MemoryRouter initialEntries={['/news']}>
        <Topbar />
      </MemoryRouter>,
    )
    expect(screen.getByText('اخبار')).toBeInTheDocument()
    expect(screen.getByText('محتوا')).toBeInTheDocument()
    expect(screen.getByText('admin@example.com')).toBeInTheDocument()
    expect(screen.getByText('مدیر')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'خروج' })).toBeInTheDocument()
  })

  it('برای مسیر ریشه عنوان داشبورد و برای مسیر ناشناس عنوان پنل را می‌دهد', () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <Topbar />
      </MemoryRouter>,
    )
    expect(screen.getByText('داشبورد')).toBeInTheDocument()
    unmount()
    render(
      <MemoryRouter initialEntries={['/unknown']}>
        <Topbar />
      </MemoryRouter>,
    )
    expect(screen.getByText('پنل مدیریت')).toBeInTheDocument()
  })

  it('دکمهٔ خروج را به logout می‌دهد و وضعیت انتظار را نشان می‌دهد', () => {
    const { rerender } = render(<MemoryRouter><Topbar /></MemoryRouter>)
    auth.useLogout.mockReturnValue({ mutate: logoutMutate, isPending: true })
    rerender(<MemoryRouter><Topbar /></MemoryRouter>)
    expect(screen.getByRole('button', { name: 'در حال خروج…' })).toBeDisabled()
    auth.useLogout.mockReturnValue({ mutate: logoutMutate, isPending: false })
    rerender(<MemoryRouter><Topbar /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'خروج' }))
    expect(logoutMutate).toHaveBeenCalled()
  })

  it('جست‌وجوی مدیر را با تأخیر اجرا و نتیجه را ناوبری می‌کند', () => {
    vi.useFakeTimers()
    try {
      search.useAdminSearch.mockReturnValue({
        isPending: false,
        data: { results: [{ kind: 'ad', id: '1', label: 'مشتری', meta: 'ایمیل', href: '/ads?q=1' }] },
      })
      render(
        <MemoryRouter initialEntries={['/ads']}>
          <Routes>
            <Route path="/ads" element={<Topbar />} />
            <Route path="/ads2" element={<div>مقصد</div>} />
          </Routes>
        </MemoryRouter>,
      )
      const input = screen.getByLabelText('جست‌وجوی سراسری مشتری')
      fireEvent.change(input, { target: { value: 'ab' } })
      act(() => {
        vi.advanceTimersByTime(400)
      })
      expect(search.useAdminSearch).toHaveBeenCalledWith('ab')
      fireEvent.click(screen.getByRole('button', { name: /مشتری/ }))
      expect(screen.queryByText('مشتری')).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('حالت انتظار و نبود نتیجه را نشان می‌دهد', () => {
    search.useAdminSearch.mockReturnValue({ isPending: true, data: undefined })
    const { unmount } = render(<MemoryRouter><Topbar /></MemoryRouter>)
    const input = screen.getByLabelText('جست‌وجوی سراسری مشتری')
    fireEvent.change(input, { target: { value: 'ab' } })
    expect(screen.getByText('در حال جست‌وجو…')).toBeInTheDocument()
    unmount()

    search.useAdminSearch.mockReturnValue({ isPending: false, data: { results: [] } })
    render(<MemoryRouter><Topbar /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('جست‌وجوی سراسری مشتری'), { target: { value: 'ab' } })
    expect(screen.getByText('نتیجه‌ای پیدا نشد.')).toBeInTheDocument()
  })

  it('برای ناظر جست‌وجو ندارد و نام خالی را با برچسب پیش‌فرض نشان می‌دهد', () => {
    auth.useAuth.mockReturnValue({
      user: { ...admin, role: 'moderator', displayName: '' },
      isLoading: false,
      isError: false,
    })
    render(<MemoryRouter><Topbar /></MemoryRouter>)
    expect(screen.queryByLabelText('جست‌وجوی سراسری مشتری')).not.toBeInTheDocument()
    expect(screen.getByText('مدیر')).toBeInTheDocument()
  })

  it('بستن نتایج با blur بعد از تأخیر انجام می‌شود', () => {
    vi.useFakeTimers()
    try {
      render(<MemoryRouter><Topbar /></MemoryRouter>)
      const input = screen.getByLabelText('جست‌وجوی سراسری مشتری')
      fireEvent.change(input, { target: { value: 'ab' } })
      fireEvent.blur(input)
      act(() => {
        vi.advanceTimersByTime(200)
      })
      expect(screen.queryByText('در حال جست‌وجو…')).not.toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('AdminLayout', () => {
  it('پوسته را با محتوای مسیر رندر می‌کند', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route index element={<div>محتوای صفحه</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('محتوای صفحه')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'منوی مدیریت' })).toBeInTheDocument()
  })
})

describe('RequireAdmin', () => {
  const renderGuard = (path = '/', user = admin, isLoading = false) => {
    auth.useAuth.mockReturnValue({ user, isLoading, isError: false })
    return render(
      <MemoryRouter initialEntries={['/news?page=2']}>
        <Routes>
          <Route path="/news" element={<RequireAdmin path={path}><div>محتوا</div></RequireAdmin>} />
          <Route path="/login" element={<div>ورود</div>} />
        </Routes>
      </MemoryRouter>,
    )
  }

  it('در حال بررسی، لودر نشان می‌دهد', () => {
    renderGuard('/', admin, true)
    expect(screen.getByText('در حال بررسی دسترسی…')).toBeInTheDocument()
  })

  it('مهمان را با مسیر بازگشت به ورود می‌فرستد', () => {
    renderGuard('/', null as never)
    expect(screen.getByText('ورود')).toBeInTheDocument()
  })

  it('نقش مجاز را عبور می‌دهد', () => {
    renderGuard('/', admin)
    expect(screen.getByText('محتوا')).toBeInTheDocument()
  })

  it('نقش کارمند بدون دسترسی، پیام مخصوص مدیر و امکان خروج می‌دهد', () => {
    renderGuard('/ads', { ...admin, role: 'moderator' })
    expect(screen.getByText('این صفحه برای این حساب باز نیست')).toBeInTheDocument()
    expect(screen.getByText(/فقط برای مدیر کامل/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'خروج و ورود با حساب دیگر' }))
    expect(logoutMutate).toHaveBeenCalled()
  })

  it('نقش غیرکارمند پیام حساب مناسب می‌بیند', () => {
    renderGuard('/', { ...admin, role: 'member' })
    expect(screen.getByText(/حسابی با نقش admin، moderator یا finance/)).toBeInTheDocument()
  })

  it('خطای دریافت نشست را fail-closed قفل می‌کند و دکمهٔ تلاش مجدد دارد', () => {
    const refetch = vi.fn()
    auth.useAuth.mockReturnValue({ user: null, isLoading: false, isError: true, refetch })
    render(
      <MemoryRouter initialEntries={['/news']}>
        <Routes>
          <Route path="/news" element={<RequireAdmin path="/"><div>محتوا</div></RequireAdmin>} />
          <Route path="/login" element={<div>ورود</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('بررسی وضعیت نشست ناموفق بود')).toBeInTheDocument()
    expect(screen.queryByText('محتوا')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'تلاش مجدد' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('مسیر مالک مالی غیرمجاز، پیام نقش کارمند می‌دهد', () => {
    renderGuard('/news', { ...admin, role: 'finance' })
    expect(screen.getByText(/فقط برای مدیر کامل/)).toBeInTheDocument()
  })

  it('وقتی 2FA اجباری است، ناظر بدون 2FA را به /security هدایت می‌کند و finance را نه', () => {
    auth.useTwoFactorRequired.mockReturnValue(true)
    auth.useAuth.mockReturnValue({
      user: { ...admin, role: 'moderator', twoFactorEnabled: false },
      isLoading: false,
      isError: false,
    })
    const { unmount } = render(
      <MemoryRouter initialEntries={['/listings']}>
        <Routes>
          <Route path="/listings" element={<RequireAdmin path="/listings"><div>محتوا</div></RequireAdmin>} />
          <Route path="/security" element={<div>تنظیم 2FA</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('تنظیم 2FA')).toBeInTheDocument()
    unmount()

    auth.useAuth.mockReturnValue({
      user: { ...admin, role: 'finance', twoFactorEnabled: false },
      isLoading: false,
      isError: false,
    })
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <Routes>
          <Route path="/reports" element={<RequireAdmin path="/reports"><div>گزارش مالی</div></RequireAdmin>} />
          <Route path="/security" element={<div>تنظیم 2FA</div>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('گزارش مالی')).toBeInTheDocument()
  })
})

describe('پوشش فوکوس و فشردن نتیجهٔ جست‌وجو', () => {
  it('فوکوس ورودی را باز می‌کند و فشردن نتیجه ناوبری می‌کند', () => {
    search.useAdminSearch.mockReturnValue({
      isPending: false,
      data: { results: [{ kind: 'ad', id: '1', label: 'نتیجه', meta: 'متا', href: '/ads' }] },
    })
    render(<MemoryRouter><Topbar /></MemoryRouter>)
    const input = screen.getByLabelText('جست‌وجوی سراسری مشتری')
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'ab' } })
    fireEvent.mouseDown(screen.getByRole('button', { name: /نتیجه/ }))
    fireEvent.click(screen.getByRole('button', { name: /نتیجه/ }))
    expect(screen.queryByRole('button', { name: /نتیجه/ })).not.toBeInTheDocument()
  })
})
