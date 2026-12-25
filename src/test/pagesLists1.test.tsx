import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(() => ({ user: { role: 'admin' } })),
  useContentReports: vi.fn(),
  useResolveContentReport: vi.fn(),
  useAdminJobs: vi.fn(),
  useJobOptions: vi.fn(),
  useDeleteJob: vi.fn(),
  useOutbox: vi.fn(),
  useRetryOutboxNotification: vi.fn(),
  useDebouncedValue: vi.fn((value: unknown) => value),
}))

vi.mock('@/hooks/useAuth', () => ({ useAuth: mocks.useAuth }))
vi.mock('@/hooks/useContentReports', () => ({
  useContentReports: mocks.useContentReports,
  useResolveContentReport: mocks.useResolveContentReport,
}))
vi.mock('@/hooks/useAdminJobs', () => ({
  useAdminJobs: mocks.useAdminJobs,
  useJobOptions: mocks.useJobOptions,
  useDeleteJob: mocks.useDeleteJob,
}))
vi.mock('@/hooks/useOutbox', () => ({
  useOutbox: mocks.useOutbox,
  useRetryOutboxNotification: mocks.useRetryOutboxNotification,
}))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: mocks.useDebouncedValue }))
vi.mock('@/components/JobFormModal/JobFormModal', () => ({
  default: ({ open, item, onClose }: { open: boolean; item: unknown; onClose: () => void }) =>
    open ? <div>فرم شغل {item ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))

import ContentReportsPage from '@/pages/ContentReportsPage/ContentReportsPage'
import JobsPage from '@/pages/JobsPage/JobsPage'
import OutboxPage from '@/pages/OutboxPage/OutboxPage'

const resolveMutate = vi.fn()
const deleteMutate = vi.fn()
const retryMutate = vi.fn()

beforeEach(() => {
  for (const mock of Object.values(mocks)) {
    if (mock !== mocks.useDebouncedValue) mock.mockReset()
  }
  resolveMutate.mockReset()
  deleteMutate.mockReset()
  retryMutate.mockReset()
  mocks.useDebouncedValue.mockImplementation((value: unknown) => value)
  mocks.useResolveContentReport.mockReturnValue({
    mutate: resolveMutate,
    reset: vi.fn(),
    isPending: false,
    error: null,
  })
  mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useAdminJobs.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useJobOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [{ slug: 'it', label: 'IT' }], cities: [] } })
  mocks.useDeleteJob.mockReturnValue({ mutate: deleteMutate, isPending: false, error: null })
  mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useRetryOutboxNotification.mockReturnValue({ mutate: retryMutate, reset: vi.fn(), isPending: false, error: null })
})

const report = {
  id: 'r1',
  targetType: 'news',
  targetId: 'n1',
  targetSlug: 's',
  targetTitle: 'خبر گزارش‌شده',
  targetUrl: '/news/s',
  reason: 'copyright',
  details: '',
  reporterEmail: '',
  status: 'open',
  actionTaken: 'none',
  reportCount: 3,
  resolutionNote: '',
  resolvedAt: null,
  resolvedByName: '',
  firstReportedAt: '2026-01-01T00:00:00Z',
  lastReportedAt: '2026-01-02T00:00:00Z',
  waitingHours: 30,
  createdAt: '2026-01-01T00:00:00Z',
}

const resolvedReport = {
  ...report,
  id: 'r2',
  status: 'resolved',
  actionTaken: 'removed',
  resolutionNote: 'حذف شد',
  resolvedAt: '2026-01-03T00:00:00Z',
  resolvedByName: '',
  details: 'توضیح',
  reporterEmail: 'a@b.se',
  waitingHours: 2,
}

describe('ContentReportsPage', () => {
  const renderPage = () => render(<MemoryRouter><ContentReportsPage /></MemoryRouter>)

  it('حالت بارگذاری، خطا و خالی را پوشش می‌دهد', () => {
    mocks.useContentReports.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت گزارش‌ها…')).toBeInTheDocument()
    unmount()
    mocks.useContentReports.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('قطع'),
      data: undefined,
    })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    error.unmount()
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    renderPage()
    expect(screen.getByText('گزارشی با این فیلترها نیست')).toBeInTheDocument()
  })

  it('ردیف باز و رسیدگی‌شده را با جزئیات نشان می‌دهد', () => {
    mocks.useContentReports.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [report, resolvedReport],
        total: 2,
        summary: { open: 1, openClassified: 0, openJob: 0, openNews: 1, removed: 1, oldestOpenAgeSeconds: 10 },
      },
    })
    renderPage()
    expect(screen.getAllByRole('link', { name: 'خبر گزارش‌شده' })[0]).toHaveAttribute(
      'href',
      'http://localhost:5180/news/s',
    )
    expect(screen.getAllByText('نقض حق نشر').length).toBe(2)
    expect(screen.getByText(/۱ روز/)).toBeInTheDocument()
    expect(screen.getByText('محتوا برداشته شد')).toBeInTheDocument()
    expect(screen.getByText('حذف شد')).toBeInTheDocument()
    expect(screen.getByText('a@b.se')).toBeInTheDocument()
    expect(screen.getByText(/سیستم/)).toBeInTheDocument()
  })

  it('فیلترها و صفحه‌بندی را تغییر می‌دهد', () => {
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [report], total: 100 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'خبر' } })
    expect(mocks.useContentReports).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'خبر', status: 'open', limit: 25, offset: 0 }),
    )
    fireEvent.change(screen.getByLabelText('نوع محتوا'), { target: { value: 'job' } })
    expect(mocks.useContentReports).toHaveBeenLastCalledWith(
      expect.objectContaining({ targetType: 'job' }),
    )
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: '' } })
    expect(mocks.useContentReports).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: undefined }),
    )
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    expect(mocks.useContentReports).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 25 }))
  })

  it('برداشتن محتوا دلیل کوتاه را رد و درخواست معتبر را می‌فرستد', () => {
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [report], total: 1 } })
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'برداشتن محتوا' })[0])
    expect(screen.getByText(/از سایت برداشته می‌شود/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'برداشتن محتوا' }).at(-1)!)
    expect(screen.getByText(/حداقل ۵ نویسه/)).toBeInTheDocument()
    expect(resolveMutate).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText(/دلیل برداشتن/), {
      target: { value: 'محتوای نامناسب' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'برداشتن محتوا' }).at(-1)!)
    expect(resolveMutate).toHaveBeenCalledWith(
      { id: 'r1', payload: { action: 'remove', note: 'محتوای نامناسب' } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => (resolveMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    expect(screen.queryByText(/از سایت برداشته می‌شود/)).not.toBeInTheDocument()
  })

  it('رد گزارش با یادداشت خالی و حالت در جریان/خطا', () => {
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [report], total: 1 } })
    mocks.useResolveContentReport.mockReturnValue({
      mutate: resolveMutate,
      reset: vi.fn(),
      isPending: true,
      error: Object.assign(new Error('ثبت نشد'), { fields: { note: 'یادداشت نامعتبر' } }),
    })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'رد گزارش' }))
    expect(screen.getByText(/بدون تغییر محتوا بسته می‌شود/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ثبت…' })).toBeDisabled()
    expect(screen.getByText('ثبت نشد')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('یادداشت بررسی (اختیاری)'), { target: { value: ' ' } })
    fireEvent.click(screen.getByRole('button', { name: 'در حال ثبت…' }))
    expect(resolveMutate).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(screen.queryByText(/بدون تغییر محتوا/)).not.toBeInTheDocument()
  })

  it('بستن مودال در حال ارسال را نادیده می‌گیرد', () => {
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [report], total: 1 } })
    mocks.useResolveContentReport.mockReturnValue({
      mutate: resolveMutate,
      reset: vi.fn(),
      isPending: true,
      error: null,
    })
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'برداشتن محتوا' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/از سایت برداشته می‌شود/)).toBeInTheDocument()
  })

  it('برای نقش غیر از مدیر کامل، برداشتن گزارش خبر را غیرفعال می‌کند', () => {
    mocks.useAuth.mockReturnValue({ user: { role: 'moderator' } })
    mocks.useContentReports.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [{ ...report, targetType: 'news' }], total: 1 },
    })
    try {
      renderPage()
      const btn = screen.getByRole('button', { name: 'برداشتن محتوا' })
      expect(btn).toBeDisabled()
      expect(btn).toHaveAttribute('title', 'برداشتن خبر فقط برای مدیر کامل مجاز است')
    } finally {
      mocks.useAuth.mockReturnValue({ user: { role: 'admin' } })
    }
  })
})

const job = {
  id: 'j1',
  slug: 'dev',
  title: 'برنامه‌نویس',
  description: 'd',
  categorySlug: 'it',
  categoryLabel: 'IT',
  citySlug: null,
  cityLabel: '',
  employmentType: 'full-time',
  companyName: 'شرکت',
  isRemote: false,
  salaryMin: null,
  salaryMax: null,
  salaryCurrency: 'SEK',
  salaryPeriod: null,
  contactEmail: 'a@b.se',
  applyUrl: '',
  status: 'active',
  publishedAt: '2026-01-01T00:00:00Z',
  expiresAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
}

describe('JobsPage', () => {
  const renderPage = () => render(<MemoryRouter><JobsPage /></MemoryRouter>)

  it('خطای گزینه‌ها و نبود دسته را نشان می‌دهد', () => {
    mocks.useJobOptions.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('گزینه‌ها'),
      data: undefined,
    })
    const { unmount } = renderPage()
    expect(screen.getByText(/گزینه‌ها/)).toBeInTheDocument()
    unmount()
    mocks.useJobOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [] } })
    renderPage()
    expect(screen.getByText(/هیچ دستهٔ شغلی تعریف نشده/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'آگهی کاری جدید' }).every((button) => button.hasAttribute('disabled'))).toBe(true)
  })

  it('بارگذاری، خطا و خالی فهرست را پوشش می‌دهد', () => {
    mocks.useAdminJobs.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت آگهی‌های کاری…')).toBeInTheDocument()
    unmount()
    mocks.useAdminJobs.mockReturnValue({
      isPending: false,
      isError: true,
      error: new Error('فهرست'),
      data: undefined,
    })
    const error = renderPage()
    expect(screen.getByText(/فهرست/)).toBeInTheDocument()
    error.unmount()
    renderPage()
    expect(screen.getByText('آگهی کاری با این فیلترها نیست')).toBeInTheDocument()
  })

  it('ردیف منتشرشده و پیش‌نویس را نشان می‌دهد و فرم‌ها را باز می‌کند', () => {
    mocks.useAdminJobs.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [job, { ...job, id: 'j2', status: 'draft', companyName: '', categoryLabel: '', cityLabel: '', employmentType: 'other' }],
        total: 2,
      },
    })
    renderPage()
    expect(screen.getByRole('link', { name: /مشاهده در سایت/ })).toHaveAttribute(
      'href',
      'http://localhost:5180/jobs/dev',
    )
    expect(screen.getByText('در سایت منتشر نشده')).toBeInTheDocument()
    expect(screen.getByText('other')).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('فرم شغل ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getByRole('button', { name: 'آگهی کاری جدید' }))
    expect(screen.getByText('فرم شغل ساخت')).toBeInTheDocument()
  })

  it('حذف قطعی را با موفقیت و در جریان/خطا مدیریت می‌کند', () => {
    mocks.useAdminJobs.mockReturnValue({ isPending: false, isError: false, data: { items: [job], total: 1 } })
    mocks.useDeleteJob.mockReturnValue({ mutate: deleteMutate, isPending: true, error: new Error('حذف نشد') })
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    expect(screen.getByRole('button', { name: 'در حال حذف…' })).toBeDisabled()
    expect(screen.getByText('حذف نشد')).toBeInTheDocument()
    expect(deleteMutate).not.toHaveBeenCalled()
  })

  it('فیلترها را تغییر می‌دهد و حذف موفق مودال را می‌بندد', () => {
    mocks.useAdminJobs.mockReturnValue({ isPending: false, isError: false, data: { items: [job], total: 1 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    expect(mocks.useAdminJobs).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'x' }))
    fireEvent.change(screen.getByLabelText('دسته'), { target: { value: 'it' } })
    expect(mocks.useAdminJobs).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'it' }))
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'active' } })
    expect(mocks.useAdminJobs).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'active' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'حذف قطعی' }))
    expect(deleteMutate).toHaveBeenCalledWith('j1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    act(() => (deleteMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    expect(screen.queryByText(/برای همیشه حذف می‌شود/)).not.toBeInTheDocument()
  })
})

const notice = {
  id: 'o1',
  requestId: null,
  recipient: 'a@b.se',
  template: 'request_approved',
  status: 'failed',
  attempts: 2,
  lastError: 'خطا',
  sentAt: null,
  nextAttemptAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

const outboxData = {
  items: [notice],
  total: 1,
  summary: { counts: { queued: 1, sent: 2, skipped: 0, failed: 1 }, oldestQueuedSeconds: 10, oldestFailedSeconds: 90_000 },
  delivery: { transport: 'log', maxAttempts: 5 },
}

describe('OutboxPage', () => {
  const renderPage = () => render(<MemoryRouter><OutboxPage /></MemoryRouter>)

  it('هشدار transport آزمایشی، بارگذاری، خطا و خالی را پوشش می‌دهد', () => {
    mocks.useOutbox.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت صف اعلان‌ها…')).toBeInTheDocument()
    unmount()
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    error.unmount()
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    renderPage()
    expect(screen.getByText('اعلانی با این فیلترها نیست')).toBeInTheDocument()
  })

  it('ردیف‌ها، سن‌ها و قالب ناشناس را نشان می‌دهد', () => {
    mocks.useOutbox.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        ...outboxData,
        items: [
          notice,
          { ...notice, id: 'o2', status: 'queued', nextAttemptAt: '2026-01-02T00:00:00Z', sentAt: '2026-01-01T00:01:00Z', template: 'unknown' },
          { ...notice, id: 'o3', status: 'sent', lastError: null },
          { ...notice, id: 'o4', status: 'skipped', lastError: null },
        ],
      },
    })
    renderPage()
    expect(screen.getAllByText(/آزمایشی \(«log»\)/).length).toBeGreaterThan(0)
    expect(screen.getByText(/کمتر از یک دقیقه/)).toBeInTheDocument()
    expect(screen.getByText(/۱ روز/)).toBeInTheDocument()
    expect(screen.getByText('unknown')).toBeInTheDocument()
    expect(screen.getByText(/تلاش بعدی/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'ارسال دوباره' }).length).toBe(2)
  })

  it('ارسال دوبارهٔ ردیف ناموفق و پیام‌های نتیجه', () => {
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: outboxData })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'ارسال دوباره' }))
    expect(screen.getByText(/آخرین خطا: خطا/)).toBeInTheDocument()
    expect(screen.getAllByText(/آزمایشی \(«log»\)/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    expect(retryMutate).toHaveBeenCalledWith('o1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    const onSuccess = retryMutate.mock.calls[0][1] as { onSuccess: (result: unknown) => void }
    act(() =>
      onSuccess.onSuccess({
        item: { ...notice, status: 'sent', template: 'request_approved', recipient: 'a@b.se' },
        delivery: { transport: 'log', maxAttempts: 5 },
        dispatch: {},
      }),
    )
    expect(screen.getByText(/علامت ارسال‌شده خورد/)).toBeInTheDocument()
  })

  it('پیام queued، وضعیت دیگر و transport واقعی را پوشش می‌دهد', () => {
    mocks.useOutbox.mockReturnValue({
      isPending: false,
      isError: false,
      data: { ...outboxData, delivery: { transport: 'resend', maxAttempts: 5 } },
    })
    renderPage()
    expect(screen.queryByText(/حالت آزمایشی/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ارسال دوباره' }))
    expect(screen.queryByText(/آزمایشی \(«log»\)/)).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    const onSuccess = retryMutate.mock.calls[0][1] as { onSuccess: (result: unknown) => void }
    act(() =>
      onSuccess.onSuccess({
        item: { ...notice, status: 'sent', template: 'request_approved', recipient: 'a@b.se' },
        delivery: { transport: 'resend', maxAttempts: 5 },
      }),
    )
    expect(screen.getByText(/به a@b.se ارسال شد/)).toBeInTheDocument()
  })

  it('نتیجهٔ queued و failure را نشان می‌دهد و حالت ارسال را قفل می‌کند', () => {
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: outboxData })
    mocks.useRetryOutboxNotification.mockReturnValue({
      mutate: retryMutate,
      reset: vi.fn(),
      isPending: true,
      error: new Error('ارسال نشد'),
    })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'ارسال دوباره' }))
    expect(screen.getByText('ارسال نشد')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ارسال…' })).toBeDisabled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/دوباره برای/)).toBeInTheDocument()
  })

  it('فیلترها را تغییر می‌دهد', () => {
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: outboxData })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'a@b.se' } })
    expect(mocks.useOutbox).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'a@b.se' }))
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'failed' } })
    expect(mocks.useOutbox).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'failed' }))
    fireEvent.change(screen.getByLabelText('قالب'), { target: { value: 'request_approved' } })
    expect(mocks.useOutbox).toHaveBeenLastCalledWith(expect.objectContaining({ template: 'request_approved' }))
  })
})

describe('باقی‌مانده گزارش تخلف، شغل و صندوق', () => {
  it('گزارش با دلیل غیرکپی و سن کمتر از یک روز', () => {
    mocks.useContentReports.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [{ ...report, reason: 'spam', waitingHours: 2 }], total: 1 },
    })
    render(<MemoryRouter><ContentReportsPage /></MemoryRouter>)
    expect(screen.getByText('تبلیغات مزاحم')).toBeInTheDocument()
    expect(document.body.textContent).toContain('۲ ساعت')
  })

  it('فرم جست‌وجوی شغل، فرم و حذف را می‌بندد', () => {
    mocks.useAdminJobs.mockReturnValue({ isPending: false, isError: false, data: { items: [job], total: 1 } })
    render(<MemoryRouter><JobsPage /></MemoryRouter>)
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })

  it('سن دقیقه و ساعت و نتیجهٔ صف و ناموفق صندوق را نشان می‌دهد', () => {
    mocks.useOutbox.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        ...outboxData,
        summary: { ...outboxData.summary, oldestQueuedSeconds: 120, oldestFailedSeconds: 7200 },
      },
    })
    render(<MemoryRouter><OutboxPage /></MemoryRouter>)
    expect(document.body.textContent).toContain('۲ دقیقه')
    expect(document.body.textContent).toContain('۲ ساعت')
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    const onSuccess = retryMutate.mock.calls[0][1] as { onSuccess: (result: unknown) => void }
    act(() =>
      onSuccess.onSuccess({
        item: { ...notice, status: 'queued' },
        delivery: { transport: 'log', maxAttempts: 5 },
      }),
    )
    expect(screen.getByText(/دوباره در صف است/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    act(() =>
      (retryMutate.mock.calls[1][1] as { onSuccess: (result: unknown) => void }).onSuccess({
        item: { ...notice, status: 'failed' },
        delivery: { transport: 'log', maxAttempts: 5 },
      }),
    )
    expect(screen.getByText(/وضعیت ردیف/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })
})

describe('شاخه‌های باقی‌ماندهٔ گزارش، شغل و صندوق', () => {
  it('رد گزارش با یادداشت خالی می‌فرستد و Escape را می‌بندد', () => {
    mocks.useContentReports.mockReturnValue({ isPending: false, isError: false, data: { items: [report], total: 1 } })
    render(<MemoryRouter><ContentReportsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'رد گزارش' }))
    fireEvent.change(screen.getByLabelText('یادداشت بررسی (اختیاری)'), { target: { value: '  ' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'رد گزارش' }).at(-1)!)
    expect(resolveMutate).toHaveBeenCalledWith(
      { id: 'r1', payload: { action: 'dismiss', note: null } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'رد گزارش' }).at(-1)!)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText(/بدون تغییر محتوا/)).not.toBeInTheDocument()
  })

  it('شغل بدون تاریخ انتشار و Escape حذف را می‌پوشاند', () => {
    mocks.useAdminJobs.mockReturnValue({ isPending: false, isError: false, data: { items: [{ ...job, publishedAt: null }], total: 1 } })
    render(<MemoryRouter><JobsPage /></MemoryRouter>)
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText(/حذف قطعی/)).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'حذف قطعی' }))
    expect(deleteMutate).toHaveBeenCalled()
  })

  it('صندوق بدون خلاصه و Escape ارسال دوباره را می‌پوشاند', () => {
    mocks.useOutbox.mockReturnValue({ isPending: false, isError: false, data: { items: [notice], total: 1 } })
    render(<MemoryRouter><OutboxPage /></MemoryRouter>)
    expect(document.body.textContent).toContain('—')
    fireEvent.click(screen.getAllByRole('button', { name: 'ارسال دوباره' }).at(-1)!)
    fireEvent.keyDown(document, { key: 'Escape' })
  })
})
