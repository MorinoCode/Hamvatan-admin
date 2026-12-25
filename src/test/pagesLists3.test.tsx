import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useAdminNews: vi.fn(),
  useNewsOptions: vi.fn(),
  useDeleteNews: vi.fn(),
  useCurrentUser: vi.fn(),
  useTwoFactorRequired: vi.fn(),
  useTeam: vi.fn(),
  useUpdateTeamMember: vi.fn(),
  useTwoFactorStatus: vi.fn(),
  useSetupTwoFactor: vi.fn(),
  useEnableTwoFactor: vi.fn(),
  useDisableTwoFactor: vi.fn(),
  useAdReport: vi.fn(),
  useAuth: vi.fn(),
  useCampaignReportLink: vi.fn(),
  downloadAdReportCsv: vi.fn(),
  absoluteApiUrl: vi.fn(),
  useDebouncedValue: vi.fn((value: unknown) => value),
}))

vi.mock('@/hooks/useAdminNews', () => ({
  useAdminNews: mocks.useAdminNews,
  useNewsOptions: mocks.useNewsOptions,
  useDeleteNews: mocks.useDeleteNews,
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: mocks.useAuth, useCurrentUser: mocks.useCurrentUser, useTwoFactorRequired: mocks.useTwoFactorRequired }))
vi.mock('@/hooks/useAdminOps', () => ({ useTeam: mocks.useTeam, useUpdateTeamMember: mocks.useUpdateTeamMember, useAdReport: mocks.useAdReport }))
vi.mock('@/hooks/useTwoFactor', () => ({
  useTwoFactorStatus: mocks.useTwoFactorStatus,
  useSetupTwoFactor: mocks.useSetupTwoFactor,
  useEnableTwoFactor: mocks.useEnableTwoFactor,
  useDisableTwoFactor: mocks.useDisableTwoFactor,
}))
vi.mock('@/hooks/useAdOps', () => ({ useCampaignReportLink: mocks.useCampaignReportLink }))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: mocks.useDebouncedValue }))
vi.mock('@/services/adminService', () => ({
  downloadAdReportCsv: mocks.downloadAdReportCsv,
  absoluteApiUrl: mocks.absoluteApiUrl,
}))
vi.mock('@/components/NewsFormModal/NewsFormModal', () => ({
  default: ({ open, item, onClose }: { open: boolean; item: unknown; onClose: () => void }) =>
    open ? <div>فرم خبر {item ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))
vi.mock('@/components/StepUpPrompt/StepUpPrompt', () => ({
  default: ({ onVerified }: { onVerified: () => void }) => (
    <button onClick={onVerified}>تأیید مجدد</button>
  ),
}))

import NewsPage from '@/pages/NewsPage/NewsPage'
import TeamPage from '@/pages/TeamPage/TeamPage'
import ReportsPage from '@/pages/ReportsPage/ReportsPage'

const deleteNewsMutate = vi.fn()
const updateMutate = vi.fn()
const setupMutate = vi.fn()
const enableMutate = vi.fn()
const disableMutate = vi.fn()
const linkMutateAsync = vi.fn()

const newsItem = {
  id: 'n1',
  slug: 'news',
  title: 'خبر',
  summary: 'خلاصه',
  titleSv: 'Titel',
  excerptSv: 'Text',
  bodySv: 'Body',
  coverImageUrl: null,
  imageAlt: null,
  body: 'b',
  categorySlug: 'cat',
  categoryLabel: 'دسته',
  sourceSlug: null,
  sourceLabel: '',
  sourceUrl: '',
  readingTime: null,
  status: 'published',
  publishedAt: '2026-01-01T00:00:00Z',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

const member = {
  id: 'u1',
  email: 'a@b.se',
  displayName: 'مدیر',
  role: 'admin',
  status: 'active',
  version: 1,
  twoFactorEnabled: true,
  lastLoginAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  openAssigned: 2,
  assignmentCapacity: 2,
  atCapacity: true,
}

const currentUser = { id: 'u1', role: 'admin', twoFactorEnabled: false }

const report = {
  from: '2026-01-01',
  to: '2026-01-02',
  campaignId: null,
  totals: { impressions: 100, clicks: 10, ctr: 10 },
  series: [{ day: '2026-01-01', impressions: 100, clicks: 10 }],
  campaigns: [
    { id: 'c1', name: 'کمپین', advertiserName: 'مشتری', impressions: 100, clicks: 10, ctr: 10, rejectedEvents: 2, suspicious: true },
    { id: 'c2', name: 'دوم', advertiserName: 'دیگر', impressions: 1, clicks: 0, ctr: 0, rejectedEvents: 0, suspicious: false },
  ],
  placements: [{ code: 'news-top', label: 'بالا', impressions: 10, clicks: 1, ctr: 10 }],
  creatives: [{ id: 'cr1', title: '', type: 'banner', campaignId: 'c1', campaignName: 'کمپین', impressions: 1, clicks: 0, ctr: 0 }],
  revenue: { total: 1000, byPlacement: [{ code: 'news-top', label: 'بالا', deals: 1, amount: 1000 }] },
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) {
    if (mock !== mocks.useDebouncedValue) mock.mockReset()
  }
  mocks.useDebouncedValue.mockImplementation((value: unknown) => value)
  deleteNewsMutate.mockReset()
  updateMutate.mockReset()
  setupMutate.mockReset()
  enableMutate.mockReset()
  disableMutate.mockReset()
  linkMutateAsync.mockReset()
  mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useNewsOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [{ slug: 'cat', label: 'دسته' }], sources: [] } })
  mocks.useDeleteNews.mockReturnValue({ mutate: deleteNewsMutate, isPending: false, error: null })
  mocks.useCurrentUser.mockReturnValue({ data: currentUser })
  mocks.useTwoFactorRequired.mockReturnValue(false)
  mocks.useTeam.mockReturnValue({ isPending: false, isError: false, data: { items: [member], total: 1 } })
  mocks.useUpdateTeamMember.mockReturnValue({ mutate: updateMutate, error: null })
  mocks.useTwoFactorStatus.mockReturnValue({ isPending: false, data: { enabled: false } })
  mocks.useSetupTwoFactor.mockReturnValue({ mutate: setupMutate, isPending: false, error: null, data: undefined })
  mocks.useEnableTwoFactor.mockReturnValue({ mutate: enableMutate, isPending: false, error: null })
  mocks.useDisableTwoFactor.mockReturnValue({ mutate: disableMutate, isPending: false, error: null })
  mocks.useAdReport.mockReturnValue({ isPending: false, isError: false, data: report })
  mocks.useAuth.mockReturnValue({ user: { role: 'admin' } })
  mocks.useCampaignReportLink.mockReturnValue({ mutateAsync: linkMutateAsync, isPending: false })
  mocks.downloadAdReportCsv.mockResolvedValue(new Blob(['csv']))
  mocks.absoluteApiUrl.mockReturnValue('https://api.example/report')
})

describe('NewsPage', () => {
  const renderPage = (initial = '/') => render(<MemoryRouter initialEntries={[initial]}><NewsPage /></MemoryRouter>)

  it('ردیف‌ها، ترجمهٔ سوئدی، فیلتر URL و فرم‌ها را نشان می‌دهد', () => {
    mocks.useAdminNews.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [newsItem, { ...newsItem, id: 'n2', titleSv: '', status: 'draft', categoryLabel: '', sourceLabel: 'منبع', summary: '', publishedAt: null }], total: 2 },
    })
    renderPage('/?swedish=no')
    expect(mocks.useAdminNews).toHaveBeenLastCalledWith(expect.objectContaining({ swedish: 'no' }))
    expect(screen.getAllByText('دارد').length).toBeGreaterThan(0)
    expect(screen.getAllByText('ندارد').length).toBeGreaterThan(0)
    expect(screen.getAllByText('منبع').length).toBeGreaterThan(0)
    expect(screen.getByText('در سایت منتشر نشده')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /مشاهده در سایت/ })).toHaveAttribute('href', 'http://localhost:5180/news/news')
    fireEvent.change(screen.getByLabelText('نسخهٔ سوئدی'), { target: { value: '' } })
    expect(mocks.useAdminNews).toHaveBeenLastCalledWith(expect.objectContaining({ swedish: undefined }))
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'خبر' } })
    fireEvent.change(screen.getByLabelText('دسته'), { target: { value: 'cat' } })
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'published' } })
    expect(mocks.useAdminNews).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'خبر', category: 'cat', status: 'published' }),
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('فرم خبر ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'خبر جدید' })[0])
    expect(screen.getByText('فرم خبر ساخت')).toBeInTheDocument()
  })

  it('حذف را با موفقیت و در جریان/خطا مدیریت می‌کند', () => {
    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [newsItem], total: 1 } })
    mocks.useDeleteNews.mockReturnValue({ mutate: deleteNewsMutate, isPending: true, error: new Error('حذف') })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    expect(screen.getByRole('button', { name: 'در حال حذف…' })).toBeDisabled()
    expect(screen.getAllByText('حذف').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(screen.queryByText(/برای همیشه حذف می‌شود/)).not.toBeInTheDocument()
  })

  it('حذف موفق، بارگذاری، خطا و خالی را پوشش می‌دهد', () => {
    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [newsItem], total: 1 } })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    fireEvent.click(screen.getByRole('button', { name: 'حذف قطعی' }))
    expect(deleteNewsMutate).toHaveBeenCalledWith('n1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    act(() => (deleteNewsMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    unmount()

    mocks.useAdminNews.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const loading = renderPage()
    expect(screen.getByText('در حال دریافت اخبار…')).toBeInTheDocument()
    loading.unmount()

    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    mocks.useNewsOptions.mockReturnValue({ isPending: false, isError: true, error: new Error('گزینه'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    expect(screen.getByText(/گزینه/)).toBeInTheDocument()
    error.unmount()

    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    mocks.useNewsOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [] } })
    renderPage()
    expect(screen.getByText('خبری با این فیلترها نیست')).toBeInTheDocument()
    expect(screen.getByText(/هیچ دستهٔ خبری تعریف نشده/)).toBeInTheDocument()
  })
})

describe('TeamPage', () => {
  const renderPage = () => render(<MemoryRouter><TeamPage /></MemoryRouter>)

  it('اعضا، نقش، ظرفیت و 2FA را نشان می‌دهد', () => {
    renderPage()
    expect(screen.getAllByText('مدیر').length).toBeGreaterThan(0)
    expect(screen.getByText('a@b.se')).toBeInTheDocument()
    expect(screen.getByText('ظرفیت پر')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /نقش/ })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: /وضعیت/ })).toBeDisabled()
  })

  it('تغییر نقش عضو دیگر را می‌فرستد و خطای بدون step-up را نشان می‌دهد', () => {
    const other = { ...member, id: 'u2', email: 'b@b.se', displayName: '', role: 'moderator', status: 'suspended' }
    mocks.useTeam.mockReturnValue({ isPending: false, isError: false, data: { items: [other], total: 1 } })
    mocks.useUpdateTeamMember.mockReturnValue({ mutate: updateMutate, error: new Error('تغییر نشد') })
    renderPage()
    expect(screen.getByText('b@b.se')).toBeInTheDocument()
    expect(screen.getAllByText('تعلیق‌شده').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByRole('combobox', { name: /نقش/ }), { target: { value: 'admin' } })
    expect(updateMutate).toHaveBeenCalledWith(
      { id: 'u2', payload: { role: 'admin', version: 1 } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    fireEvent.change(screen.getByRole('combobox', { name: /وضعیت/ }), { target: { value: 'active' } })
    expect(updateMutate).toHaveBeenCalledWith(
      { id: 'u2', payload: { status: 'active', version: 1 } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(screen.getByText('تغییر نشد')).toBeInTheDocument()
  })

  it('هشدارهای 2FA و فرم step-up را نشان می‌دهد', () => {
    mocks.useTwoFactorRequired.mockReturnValue(true)
    mocks.useUpdateTeamMember.mockReturnValue({
      mutate: updateMutate,
      error: { code: 'step_up_required', message: 'تأیید لازم' },
    })
    const other = { ...member, id: 'u2', role: 'moderator' }
    mocks.useTeam.mockReturnValue({ isPending: false, isError: false, data: { items: [other], total: 1 } })
    renderPage()
    expect(screen.getByText(/باید ورود دومرحله‌ای را فعال کنید/)).toBeInTheDocument()
    fireEvent.change(screen.getByRole('combobox', { name: /نقش/ }), { target: { value: 'finance' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید مجدد' }))
    expect(updateMutate).toHaveBeenCalledTimes(2)
  })

  it('هشدار اختیاری بودن 2FA و بارگذاری/خطای تیم را پوشش می‌دهد', () => {
    mocks.useTwoFactorRequired.mockReturnValue(false)
    mocks.useTeam.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText(/اجباری نیست/)).toBeInTheDocument()
    expect(screen.getByText('در حال دریافت اعضای تیم…')).toBeInTheDocument()
    unmount()
    mocks.useTeam.mockReturnValue({ isPending: false, isError: true, error: new Error('تیم'), data: undefined })
    renderPage()
    expect(screen.getByText(/دریافت تیم ممکن نشد/)).toBeInTheDocument()
  })

  it('راه‌اندازی 2FA، کدهای بازیابی و فعال‌سازی را مدیریت می‌کند', () => {
    mocks.useSetupTwoFactor.mockReturnValue({
      mutate: setupMutate,
      isPending: false,
      error: new Error('ساخت'),
      data: { secret: 'SECRET', qrDataUrl: 'qr.png', recoveryCodes: ['r1', 'r2'] },
    })
    mocks.useEnableTwoFactor.mockReturnValue({ mutate: enableMutate, isPending: false, error: new Error('فعال') })
    renderPage()
    expect(screen.getByText('ساخت')).toBeInTheDocument()
    expect(screen.getByAltText('QR ورود دومرحله‌ای')).toHaveAttribute('src', 'qr.png')
    expect(screen.getByText('SECRET')).toBeInTheDocument()
    expect(screen.getByText('r1')).toBeInTheDocument()
    expect(screen.getAllByText('فعال').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'شروع تنظیم 2FA' }))
    expect(setupMutate).toHaveBeenCalled()
    const enableButton = screen.getByRole('button', { name: 'فعال‌کردن 2FA' })
    expect(enableButton).toBeDisabled()
    fireEvent.change(screen.getByLabelText('کد ۶ رقمی برنامه'), { target: { value: '123456' } })
    expect(enableButton).toBeEnabled()
    fireEvent.click(enableButton)
    expect(enableMutate).toHaveBeenCalledWith('123456')
  })

  it('حالت فعال 2FA، غیرفعال‌سازی و حالت در جریان را نشان می‌دهد', () => {
    mocks.useTwoFactorStatus.mockReturnValue({ isPending: false, data: { enabled: true } })
    mocks.useDisableTwoFactor.mockReturnValue({ mutate: disableMutate, isPending: true, error: new Error('غیرفعال') })
    mocks.useSetupTwoFactor.mockReturnValue({ mutate: setupMutate, isPending: true, error: null, data: undefined })
    renderPage()
    expect(screen.getByText(/ورود دومرحله‌ای فعال است/)).toBeInTheDocument()
    expect(screen.getByText('غیرفعال')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('رمز عبور'), { target: { value: 'p' } })
    fireEvent.change(screen.getByLabelText('کد ۶ رقمی یا کد بازیابی'), { target: { value: '123' } })
    expect(screen.getByRole('button', { name: 'در حال غیرفعال‌سازی…' })).toBeDisabled()
    expect(disableMutate).not.toHaveBeenCalled()
  })

  it('غیرفعال‌سازی موفق فرم را پاک می‌کند', () => {
    mocks.useTwoFactorStatus.mockReturnValue({ isPending: false, data: { enabled: true } })
    const { rerender } = renderPage()
    fireEvent.change(screen.getByLabelText('رمز عبور'), { target: { value: 'p' } })
    fireEvent.change(screen.getByLabelText('کد ۶ رقمی یا کد بازیابی'), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: 'غیرفعال‌کردن 2FA' }))
    expect(disableMutate).toHaveBeenCalledWith(
      { password: 'p', code: '123' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => (disableMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    expect(screen.getByLabelText('رمز عبور')).toHaveValue('')
    rerender(<MemoryRouter><TeamPage /></MemoryRouter>)
  })
})

describe('ReportsPage', () => {
  const renderPage = () => render(<MemoryRouter><ReportsPage /></MemoryRouter>)

  it('گزارش کامل، آمار، جایگاه، کریتیو و درآمد را نشان می‌دهد', () => {
    renderPage()
    expect(screen.getAllByText('نمایش').length).toBeGreaterThan(0)
    expect(screen.getByText('CTR مشکوک · ۲ رویداد ردشده')).toBeInTheDocument()
    expect(screen.getByText('عادی')).toBeInTheDocument()
    expect(screen.getByText('(بدون عنوان)')).toBeInTheDocument()
    expect(screen.getAllByText('بالا').length).toBeGreaterThan(0)
    expect(screen.getByText('روند روزانه')).toBeInTheDocument()
  })

  it('گزارش خالی و حالت بارگذاری/خطا را پوشش می‌دهد', () => {
    mocks.useAdReport.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...report, campaigns: [], creatives: [], revenue: { total: 0, byPlacement: [] } },
    })
    const { unmount } = renderPage()
    expect(screen.getByText('در این بازه آماری ثبت نشده است.')).toBeInTheDocument()
    expect(screen.getByText('آماری برای کریتیوها ثبت نشده است.')).toBeInTheDocument()
    expect(screen.getByText('در این بازه درآمد تأییدشده‌ای ثبت نشده است.')).toBeInTheDocument()
    unmount()

    mocks.useAdReport.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const loading = renderPage()
    expect(screen.getByText('در حال محاسبه گزارش…')).toBeInTheDocument()
    loading.unmount()

    mocks.useAdReport.mockReturnValue({ isPending: false, isError: true, error: new Error('گزارش'), data: undefined })
    renderPage()
    expect(screen.getByText(/دریافت گزارش ممکن نشد/)).toBeInTheDocument()
  })

  it('تغییر بازه و اشتراک لینک گزارش برای مدیر', async () => {
    linkMutateAsync.mockResolvedValue({ path: '/r/1' })
    renderPage()
    fireEvent.change(screen.getByLabelText('از تاریخ'), { target: { value: '2026-01-01' } })
    expect(mocks.useAdReport).toHaveBeenLastCalledWith({ from: '2026-01-01', to: expect.any(String) })
    fireEvent.change(screen.getByLabelText('تا تاریخ'), { target: { value: '2026-01-05' } })
    expect(mocks.useAdReport).toHaveBeenLastCalledWith({ from: '2026-01-01', to: '2026-01-05' })
    fireEvent.click(screen.getAllByRole('button', { name: 'لینک گزارش' })[0])
    await waitFor(() => expect(screen.getByDisplayValue('https://api.example/report')).toBeInTheDocument())
    fireEvent.focus(screen.getByDisplayValue('https://api.example/report'))
    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
    expect(screen.queryByDisplayValue('https://api.example/report')).not.toBeInTheDocument()
  })

  it('برای غیرمدیر ستون اشتراک را نشان نمی‌دهد', () => {
    mocks.useAuth.mockReturnValue({ user: { role: 'moderator' } })
    renderPage()
    expect(screen.queryByRole('button', { name: 'لینک گزارش' })).not.toBeInTheDocument()
  })

  it('CSV را دانلود می‌کند و خطای عمومی را نشان می‌دهد', async () => {
    const createObjectURL = vi.fn(() => 'blob:csv')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    let first: ReturnType<typeof renderPage>
    try {
      first = renderPage()
      fireEvent.click(screen.getByRole('button', { name: 'دریافت CSV' }))
      await waitFor(() => expect(createObjectURL).toHaveBeenCalled())
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:csv')
      expect(screen.getByRole('button', { name: 'دریافت CSV' })).toBeEnabled()
    } finally {
      vi.unstubAllGlobals()
    }
    first.unmount()
    mocks.downloadAdReportCsv.mockRejectedValue(new Error('شبکه قطع'))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'دریافت CSV' }))
    await waitFor(() => expect(screen.getByText('شبکه قطع')).toBeInTheDocument())
    mocks.downloadAdReportCsv.mockRejectedValue('bad')
    fireEvent.click(screen.getByRole('button', { name: 'دریافت CSV' }))
    await waitFor(() => expect(screen.getByText('دریافت CSV ممکن نشد')).toBeInTheDocument())
  })

  it('خطای step_up را به فرم تأیید تبدیل و بعد از تأیید دوباره تلاش می‌کند', async () => {
    const { ApiError } = await import('@/services/apiClient')
    mocks.downloadAdReportCsv.mockRejectedValueOnce(new ApiError('نیاز', { code: 'step_up_required' }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'دریافت CSV' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'تأیید مجدد' })).toBeInTheDocument())
    mocks.downloadAdReportCsv.mockResolvedValue(new Blob(['csv']))
    const createObjectURL = vi.fn(() => 'blob:csv')
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL: vi.fn() })
    try {
      fireEvent.click(screen.getByRole('button', { name: 'تأیید مجدد' }))
      await waitFor(() => expect(createObjectURL).toHaveBeenCalled())
      expect(screen.queryByRole('button', { name: 'تأیید مجدد' })).not.toBeInTheDocument()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('خطای step_up و خطای عمومی را روی ساخت لینک گزارش مدیریت می‌کند', async () => {
    const { ApiError } = await import('@/services/apiClient')
    linkMutateAsync.mockRejectedValueOnce(new ApiError('نیاز', { code: 'step_up_required' }))
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'لینک گزارش' })[0])
    await waitFor(() => expect(screen.getByRole('button', { name: 'تأیید مجدد' })).toBeInTheDocument())
    linkMutateAsync.mockResolvedValueOnce({ path: '/r/2' })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید مجدد' }))
    await waitFor(() => expect(screen.getByDisplayValue('https://api.example/report')).toBeInTheDocument())

    linkMutateAsync.mockRejectedValueOnce(new Error('خطای لینک'))
    fireEvent.click(screen.getAllByRole('button', { name: 'لینک گزارش' })[0])
    expect(await screen.findByText('خطای لینک')).toBeInTheDocument()

    linkMutateAsync.mockRejectedValueOnce('bad')
    fireEvent.click(screen.getAllByRole('button', { name: 'لینک گزارش' })[0])
    expect(await screen.findByText('ساخت لینک گزارش ممکن نشد')).toBeInTheDocument()
  })
})

describe('باقی‌مانده خبر و تیم', () => {
  it('فیلتر سوئدی مثبت، ارسال فرم و بستن را پوشش می‌دهد', () => {
    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [newsItem], total: 1 } })
    render(<MemoryRouter initialEntries={['/']}><NewsPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('نسخهٔ سوئدی'), { target: { value: 'yes' } })
    expect(mocks.useAdminNews).toHaveBeenLastCalledWith(expect.objectContaining({ swedish: 'yes' }))
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getAllByRole('button', { name: 'خبر جدید' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
  })

  it('تغییر نقش موفق، 2FA غیرفعال و حالت‌های در جریان را نشان می‌دهد', () => {
    const other = { ...member, id: 'u2', role: 'moderator', twoFactorEnabled: false }
    mocks.useTeam.mockReturnValue({ isPending: false, isError: false, data: { items: [other], total: 1 } })
    mocks.useTwoFactorStatus.mockReturnValue({ isPending: true, data: undefined })
    mocks.useSetupTwoFactor.mockReturnValue({ mutate: setupMutate, isPending: true, error: null, data: undefined })
    render(<MemoryRouter><TeamPage /></MemoryRouter>)
    expect(screen.getAllByText('غیرفعال').length).toBeGreaterThan(0)
    expect(screen.getByText('در حال بررسی وضعیت…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ساخت…' })).toBeDisabled()
    fireEvent.change(screen.getByRole('combobox', { name: /نقش/ }), { target: { value: 'admin' } })
    act(() => (updateMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
  })

  it('در حال فعال‌سازی 2FA را نشان می‌دهد', () => {
    mocks.useSetupTwoFactor.mockReturnValue({
      mutate: setupMutate,
      isPending: false,
      error: null,
      data: { secret: 'S', qrDataUrl: 'q', recoveryCodes: [] },
    })
    mocks.useEnableTwoFactor.mockReturnValue({ mutate: enableMutate, isPending: true, error: null })
    render(<MemoryRouter><TeamPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('کد ۶ رقمی برنامه'), { target: { value: '123456' } })
    expect(screen.getByRole('button', { name: 'در حال فعال‌سازی…' })).toBeDisabled()
  })
})

describe('بستن حذف خبر', () => {
  it('مودال حذف خبر را با Escape می‌بندد', () => {
    mocks.useAdminNews.mockReturnValue({ isPending: false, isError: false, data: { items: [newsItem], total: 1 } })
    render(<MemoryRouter><NewsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText(/برای همیشه حذف می‌شود/)).not.toBeInTheDocument()
  })
})
