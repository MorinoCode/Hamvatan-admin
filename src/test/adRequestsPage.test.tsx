import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  requests: vi.fn(),
  placements: vi.fn(),
  assignees: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
  needsInfo: vi.fn(),
  updateContent: vi.fn(),
  updateMeta: vi.fn(),
  fairAssign: vi.fn(),
  bulk: vi.fn(),
  ads: vi.fn(),
  upload: vi.fn(),
  conflicts: vi.fn(),
  inspect: vi.fn(),
}))

vi.mock('@/hooks/useAdminAdRequests', () => ({
  useAdminAdRequestsCursor: mocks.requests,
  // نوار ظرفیت: یک جایگاه آزاد با ردیف در انتظار و یک جایگاه پر.
  useAdRequestCapacity: () => ({
    data: {
      items: [
        { code: 'news-top', label: 'خبر — بالا', maxItems: 1, pending: 2, live: 0, full: false },
        { code: 'news-bottom', label: 'خبر — پایین', maxItems: 1, pending: 1, live: 1, full: true },
      ],
    },
    isPending: false,
  }),
  useAdRequestAssignees: mocks.assignees,
  useApproveAdRequest: mocks.approve,
  useAssignAdRequestFairly: mocks.fairAssign,
  useBulkAdRequests: mocks.bulk,
  useNeedsInfoAdRequest: mocks.needsInfo,
  useRejectAdRequest: mocks.reject,
  useUpdateAdRequestContent: mocks.updateContent,
  useUpdateAdRequestMeta: mocks.updateMeta,
}))
vi.mock('@/hooks/useAdminAds', () => ({ useAdminAds: mocks.ads, useUploadAdImage: mocks.upload }))
vi.mock('@/hooks/useAdOps', () => ({ useAdRequestConflicts: mocks.conflicts }))
vi.mock('@/hooks/usePlacements', () => ({ usePlacements: mocks.placements }))
vi.mock('@/hooks/useListUrlState', () => ({
  PAGE_SIZES: [10, 20, 50],
  useListUrlState: () => ({
    limit: 20,
    cursor: null,
    hasPrevious: false,
    setSize: vi.fn(),
    setNextCursor: vi.fn(),
    setPreviousCursor: vi.fn(),
    resetPaging: vi.fn(),
  }),
}))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (value: unknown) => value }))
vi.mock('@/hooks/useDocumentTitle', () => ({ useDocumentTitle: vi.fn() }))
vi.mock('@/services/adminService', () => ({ fieldErrorsFrom: (error: { fields?: object } | null) => error?.fields ?? {} }))
vi.mock('@/lib/creativeImage', () => {
  class AdImageError extends Error {}
  return { AD_IMAGE_ACCEPT: 'image/png', AdImageError, inspectAdImage: mocks.inspect }
})

import AdRequestsPage from '@/pages/AdRequestsPage/AdRequestsPage'
import { AdImageError } from '@/lib/creativeImage'

const approveMutate = vi.fn()
const rejectMutate = vi.fn()
const needsMutate = vi.fn()
const contentMutate = vi.fn()
const metaMutate = vi.fn()
const fairMutate = vi.fn()
const bulkMutate = vi.fn()
const uploadMutate = vi.fn()

const mutation = (mutate = vi.fn(), extra: Record<string, unknown> = {}) => ({
  mutate,
  reset: vi.fn(),
  isPending: false,
  error: null,
  ...extra,
})

const baseRequest = {
  id: 'r1',
  status: 'pending',
  advertiserName: 'برند',
  contactName: 'نام',
  contactEmail: 'a@b.se',
  contactPhone: '123',
  message: 'پیام',
  placement: 'news-top',
  placementLabel: 'بالای خانه',
  placementLiveAds: 1,
  placementMaxItems: 2,
  type: 'banner',
  title: 'عنوان',
  description: 'توضیح',
  sponsor: '',
  imageUrl: '/i.png',
  imageWidth: 10,
  imageHeight: 20,
  targetUrl: 'https://a.se',
  ctaLabel: 'کلیک',
  agreedAmount: null,
  assignedTo: 'u1',
  assignedToName: 'کارشناس',
  duplicateOf: 'r0',
  overdue: true,
  reviewNote: 'یادداشت',
  rejectionReason: 'incomplete',
  reviewedAt: '2026-01-01T00:00:00.000Z',
  createdAt: new Date(Date.now() - 3 * 3_600_000).toISOString(),
  version: 2,
  internalNote: 'داخلی',
} as never

const secondRequest = {
  ...(baseRequest as Record<string, unknown>),
  id: 'r2',
  status: 'needs_info',
  title: '',
  placement: null,
  placementLabel: null,
  type: null,
  imageUrl: '',
  duplicateOf: null,
  overdue: false,
  contactEmail: '',
  contactPhone: '',
  contactName: '',
  targetUrl: null,
  assignedTo: null,
  assignedToName: null,
  createdAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
} as never

beforeEach(() => {
  for (const fn of [approveMutate, rejectMutate, needsMutate, contentMutate, metaMutate, fairMutate, bulkMutate, uploadMutate]) fn.mockReset()
  mocks.requests.mockReturnValue({
    isPending: false,
    isError: false,
    isFetching: false,
    data: { items: [baseRequest, secondRequest, { ...(baseRequest as Record<string, unknown>), id: 'r3', status: 'rejected', rejectionReason: 'incomplete', reviewNote: 'یادداشت رد', duplicateOf: null, overdue: false }, { ...(baseRequest as Record<string, unknown>), id: 'r4', status: 'rejected', rejectionReason: 'other-x', reviewNote: 'دلیل دیگر', duplicateOf: null, overdue: false }], hasMore: true, nextCursor: 'nx', summary: { pending: 2, duplicates: 1, overdue: 1 } },
  })
  mocks.placements.mockReturnValue({ data: [{ code: 'news-top', label: 'بالای خانه', liveAds: 1, maxItems: 2, basePrice: 100, imageRules: { banner: { aspectRatio: 3, minWidth: 600, minHeight: 200, tolerance: 0.15 }, 'sponsored-card': { aspectRatio: 16 / 9, minWidth: 480, minHeight: 270, tolerance: 0.15 } } }] })
  mocks.assignees.mockReturnValue({ data: { capacity: 5, items: [{ id: 'u1', displayName: 'کارشناس', openAssigned: 1, capacity: 5, atCapacity: false }, { id: 'u2', displayName: 'پر', openAssigned: 5, capacity: 5, atCapacity: true }] } })
  mocks.approve.mockReturnValue(mutation(approveMutate))
  mocks.reject.mockReturnValue(mutation(rejectMutate))
  mocks.needsInfo.mockReturnValue(mutation(needsMutate))
  mocks.updateContent.mockReturnValue(mutation(contentMutate))
  mocks.updateMeta.mockReturnValue(mutation(metaMutate))
  mocks.fairAssign.mockReturnValue(mutation(fairMutate))
  mocks.bulk.mockReturnValue(mutation(bulkMutate))
  mocks.ads.mockReturnValue({ data: { items: [{ id: 'ad1', title: 'آگهی', state: 'live' }, { id: 'ad2', title: '', state: 'archived' }] } })
  mocks.upload.mockReturnValue(mutation(uploadMutate))
  mocks.conflicts.mockReturnValue({ data: null, isPending: false })
  mocks.inspect.mockReset().mockResolvedValue({ width: 10, height: 10 })
})

const renderPage = () => render(<MemoryRouter><AdRequestsPage /></MemoryRouter>)

describe('AdRequestsPage', () => {
  it('ردیف‌ها، وضعیت‌ها، انتخاب گروهی و صفحه‌بندی را نشان می‌دهد', () => {
    renderPage()
    expect(screen.getAllByText('بالای خانه').length).toBeGreaterThan(0)
    expect(screen.getAllByText('۱ از ۲ ظرفیت').length).toBeGreaterThan(0)
    expect(screen.getAllByText('درخواست تماس').length).toBe(1)
    expect(screen.getAllByText(/مسئول: کارشناس/).length).toBeGreaterThan(0)
    expect(screen.getByText('ارسال تکراری این فرستنده')).toBeInTheDocument()
    expect(screen.getByText('SLA · بیش از ۴۸ ساعت')).toBeInTheDocument()
    expect(screen.getByText('یادداشت')).toBeInTheDocument()
    expect(screen.getByText('اطلاعات ناقص')).toBeInTheDocument()
    expect(screen.getByText(/صف: ۲/)).toBeInTheDocument()
    // نوار ظرفیت: جایگاه پر اول می‌آید و ردیف‌های در انتظار را نشان می‌دهد.
    const strip = screen.getByTestId('capacity-strip')
    expect(strip).toHaveTextContent('خبر — پایین')
    expect(strip).toHaveTextContent('پر')
    expect(strip).toHaveTextContent(/۱ از ۱ اشغال · ۱ در انتظار/)
    expect(screen.getByText(/۱ تکراری/)).toBeInTheDocument()
    expect(screen.getByText(/۱ عقب‌افتاده/)).toBeInTheDocument()
    expect(screen.getAllByText('۳ ساعت').length).toBeGreaterThan(0)
    expect(screen.getAllByText('۱ روز').length).toBeGreaterThan(0)

    const all = screen.getByLabelText('انتخاب همه موارد باز')
    fireEvent.click(all)
    expect(screen.getByText('۲ مورد انتخاب شده')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('انتخاب عنوان'))
    expect(screen.getByText('۱ مورد انتخاب شده')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'پاک کردن' }))
    expect(screen.queryByText(/مورد انتخاب شده/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    expect(screen.queryByText(/مورد انتخاب شده/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    expect(mocks.requests).toHaveBeenCalled()
  })

  it('هر سلول ردیف برچسب کارت موبایل و ستون عملیات را دارد', () => {
    renderPage()
    const cells = [...document.querySelectorAll('.ad-requests-table tbody tr:first-child td[data-label]')]
    expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual([
      'آگهی',
      'جایگاه / ظرفیت',
      'درخواست‌دهنده',
      'سن',
      'وضعیت',
    ])
    expect(
      document.querySelector('.ad-requests-table tbody tr:first-child td.ad-requests-actions'),
    ).not.toBeNull()
    expect(
      document.querySelector('.ad-requests-table tbody tr:first-child td.ad-requests-select'),
    ).not.toBeNull()
  })

  it('فیلترها را اعمال می‌کند و فرم را تازه می‌کند', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'rejected' } })
    fireEvent.change(screen.getByLabelText('مسئول'), { target: { value: 'unassigned' } })
    fireEvent.change(screen.getByLabelText('تکراری'), { target: { value: 'only' } })
    fireEvent.click(screen.getByLabelText(/فقط عقب‌افتاده/))
    fireEvent.change(screen.getByLabelText('ترتیب'), { target: { value: 'newest' } })
    expect(mocks.requests).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'x', status: 'rejected', assigned: 'unassigned', duplicates: 'only', overdue: 'only', sort: 'newest' }),
    )
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
  })

  it('بارگذاری، خطا و خالی را نشان می‌دهد و تأیید بدون جایگاه غیرفعال است', () => {
    mocks.requests.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const loading = renderPage()
    expect(screen.getByText('در حال دریافت درخواست‌ها…')).toBeInTheDocument()
    loading.unmount()

    mocks.requests.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    error.unmount()

    mocks.requests.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [secondRequest], hasMore: false, nextCursor: null, summary: { pending: 0, duplicates: 0, overdue: 0 } },
    })
    renderPage()
    expect(screen.getByRole('button', { name: 'تأیید' })).toBeDisabled()
  })

  it('تأیید را با ظرفیت پر، جایگزین و تضاد بازه انجام می‌دهد', () => {
    mocks.placements.mockReturnValue({ data: [{ code: 'news-top', label: 'بالای خانه', liveAds: 2, maxItems: 2, basePrice: 100, imageRules: { banner: { aspectRatio: 3, minWidth: 600, minHeight: 200, tolerance: 0.15 }, 'sponsored-card': { aspectRatio: 16 / 9, minWidth: 480, minHeight: 270, tolerance: 0.15 } } }] })
    const conflictsData = {
      basePrice: 100,
      full: true,
      conflicts: [{ id: 'x1', title: 'قدیمی', campaignName: 'کمپین', endsAt: '2026-02-01T00:00:00.000Z' }],
    }
    mocks.conflicts.mockReturnValue({ data: conflictsData, isPending: true })
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    expect(screen.getAllByText(/ظرفیت این جایگاه پر است/).length).toBeGreaterThan(0)
    expect(screen.getByText(/در بازه انتخاب‌شده/)).toBeInTheDocument()
    expect(screen.getAllByText(/قدیمی/).length).toBeGreaterThan(0)
    expect(screen.getByText(/در حال بررسی ظرفیت بازه/)).toBeInTheDocument()
    // تا پاسخ بررسی ظرفیت نرسیده، ارسال عمداً غیرفعال است؛ وگرنه با دادهٔ قدیمی
    // یک لحظه قابل کلیک بود و همان ۴۰۹ی را می‌داد که این تغییر حذف می‌کند.
    expect(screen.getByRole('button', { name: 'تأیید و انتشار' })).toBeDisabled()
    mocks.conflicts.mockReturnValue({ data: conflictsData, isPending: false })
    expect(screen.getByLabelText('مبلغ توافق‌شده (کرون)')).toHaveValue(100)
    fireEvent.change(screen.getByLabelText('آگهی جایگزین‌شونده'), { target: { value: 'ad1' } })
    fireEvent.change(screen.getByLabelText('شروع انتشار (خالی = همین حالا)'), { target: { value: '2026-03-01T10:00' } })
    fireEvent.change(screen.getByLabelText('مدت کمپین (روز)'), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('مبلغ توافق‌شده (کرون)'), { target: { value: '55' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    expect(approveMutate).toHaveBeenCalledWith(
      {
        id: 'r1',
        payload: { startsAt: expect.any(String), durationDays: 10, replaceCreativeId: 'ad1', agreedAmount: 55 },
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('تأیید با مبلغ موجود و انتظار و خطا را مدیریت می‌کند', () => {
    mocks.requests.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [{ ...(baseRequest as Record<string, unknown>), agreedAmount: 70 }], hasMore: false, nextCursor: null, summary: { pending: 1, duplicates: 0, overdue: 0 } },
    })
    mocks.approve.mockReturnValue(mutation(approveMutate, { isPending: true, error: new Error('تأیید نشد') }))
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    expect(screen.getByLabelText('مبلغ توافق‌شده (کرون)')).toHaveValue(70)
    expect(screen.getByText('تأیید نشد')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال تأیید…' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('شروع انتشار (خالی = همین حالا)'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('مبلغ توافق‌شده (کرون)'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('مدت کمپین (روز)'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'در حال تأیید…' }))
  })

  it('پیش‌بررسی تصویر از قاعدهٔ جایگاه می‌آید و خطای سرور را هم نشان می‌دهد', () => {
    // تصویر نمونه ۱۰×۲۰ است؛ با قاعدهٔ بنر جایگاه (۳:۱، حداقل ۶۰۰×۲۰۰) باید
    // پیش از کلیک هشدار مسدودکننده بدهد و پیام فیلد سرور هم کنار تصویر بیاید.
    const serverError = Object.assign(new Error('اطلاعات ارسالی معتبر نیست'), {
      fields: { imageUrl: 'تصویر «بالای خانه» (news-top) با قواعد این جایگاه نمی‌خواند.' },
    })
    mocks.approve.mockReturnValue(mutation(approveMutate, { error: serverError }))
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])

    expect(screen.getByText(/سرور تأیید را با همین پیام رد می‌کند/)).toBeInTheDocument()
    expect(screen.getByText(/قاب این جایگاه 3.00:۱/)).toBeInTheDocument()
    expect(screen.getByText(/حداقل این جایگاه 600×200/)).toBeInTheDocument()
    expect(screen.getByText(/با قواعد این جایگاه نمی‌خواند/)).toBeInTheDocument()
  })

  it('رد، اطلاعات بیشتر و واگذاری را انجام می‌دهد', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: 'duplicate' } })
    fireEvent.change(screen.getByLabelText('توضیح برای آگهی‌دهنده'), { target: { value: 'تکراری' } })
    fireEvent.click(screen.getByRole('button', { name: 'رد درخواست' }))
    expect(rejectMutate).toHaveBeenCalledWith(
      { id: 'r1', note: 'تکراری', reason: 'duplicate', version: 2 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => rejectMutate.mock.calls[0][1].onSuccess())

    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    const send = screen.getByRole('button', { name: 'ارسال به آگهی‌دهنده' })
    expect(send).toBeDisabled()
    fireEvent.change(screen.getByLabelText('چه اطلاعاتی لازم است؟'), { target: { value: 'شماره' } })
    fireEvent.click(send)
    expect(needsMutate).toHaveBeenCalledWith(
      { id: 'r1', note: 'شماره', version: 2 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )

    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    expect(screen.getByText(/ظرفیت هر عضو ۵/)).toBeInTheDocument()
    expect(screen.getByText(/ظرفیت پر/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('مسئول بررسی'), { target: { value: 'u2' } })
    fireEvent.change(screen.getByLabelText(/یادداشت داخلی/), { target: { value: 'یادداشت تازه' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    expect(metaMutate).toHaveBeenCalledWith(
      { id: 'r1', payload: { assignedTo: 'u2', internalNote: 'یادداشت تازه', version: 2 } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'واگذاری عادلانه' }))
    expect(fairMutate).toHaveBeenCalledWith(
      { id: 'r1', payload: { version: 2 } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('خطاهای رد، اطلاعات و واگذاری را نشان می‌دهد', () => {
    mocks.reject.mockReturnValue(mutation(rejectMutate, { error: new Error('رد خطا'), isPending: true }))
    mocks.needsInfo.mockReturnValue(mutation(needsMutate, { error: new Error('اطلاعات خطا'), isPending: true }))
    mocks.updateMeta.mockReturnValue(mutation(metaMutate, { error: new Error('واگذاری خطا'), isPending: true }))
    mocks.fairAssign.mockReturnValue(mutation(fairMutate, { error: new Error('عادلانه خطا'), isPending: true }))
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    expect(screen.getByText('رد خطا')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ثبت…' })).toBeDisabled()

    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    expect(screen.getByText('اطلاعات خطا')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('چه اطلاعاتی لازم است؟'), { target: { value: 'x' } })
    expect(screen.getByRole('button', { name: 'ارسال به آگهی‌دهنده' })).toBeDisabled()

    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    expect(screen.getByText('واگذاری خطا')).toBeInTheDocument()
    expect(screen.getByText('عادلانه خطا')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال انتخاب مسئول…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'ذخیره' })).toBeDisabled()
  })

  it('محتوای درخواست را ویرایش و تصویر را آپلود می‌کند', async () => {
    mocks.updateContent.mockReturnValue(
      mutation(contentMutate, { error: { message: 'خطای محتوا', fields: { version: 'قدیمی', title: 'عنوان خطا' } } }),
    )
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('خطای محتوا')).toBeInTheDocument()
    expect(screen.getByText(/هم‌زمان تغییر کرده/)).toBeInTheDocument()
    expect(screen.getByText('عنوان خطا')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('نام برند', { exact: false }), { target: { value: 'برند نو' } })
    fireEvent.change(screen.getByLabelText('نام تماس', { exact: false }), { target: { value: 'نام نو' } })
    fireEvent.change(screen.getByLabelText('ایمیل تماس'), { target: { value: 'b@c.se' } })
    fireEvent.change(screen.getByLabelText('تلفن تماس'), { target: { value: '456' } })
    fireEvent.change(screen.getByLabelText('پیام درخواست‌دهنده'), { target: { value: 'پیام نو' } })
    fireEvent.change(screen.getByLabelText('قالب'), { target: { value: 'text-link' } })
    fireEvent.change(screen.getByLabelText('عنوان'), { target: { value: 'تیتر' } })
    fireEvent.change(screen.getByLabelText('نشانی مقصد'), { target: { value: 'https://b.se' } })
    fireEvent.change(screen.getByLabelText('متن دکمه'), { target: { value: 'برو' } })
    fireEvent.change(screen.getByLabelText('توضیح'), { target: { value: 'توضیح نو' } })
    fireEvent.change(screen.getByLabelText('عرض تصویر'), { target: { value: '30' } })
    fireEvent.change(screen.getByLabelText('ارتفاع تصویر'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('یا نشانی تصویر'), { target: { value: '' } })
    expect(screen.queryByAltText('پیش‌نمایش تصویر آگهی')).not.toBeInTheDocument()

    const input = document.querySelector('.ad-image-picker input[type="file"]') as HTMLInputElement
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    mocks.inspect.mockRejectedValueOnce(new AdImageError('بد'))
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('بد')).toBeInTheDocument())
    mocks.inspect.mockRejectedValueOnce(new Error('boom'))
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('تصویر انتخابی معتبر نیست')).toBeInTheDocument())
    fireEvent.change(input, { target: { files: [] } })
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onSuccess({ url: '/new.png', width: 50, height: 60 }))
    expect(screen.getByAltText('پیش‌نمایش تصویر آگهی')).toHaveAttribute('src', '/new.png')
    fireEvent.click(screen.getByRole('button', { name: 'حذف تصویر' }))
    expect(screen.queryByAltText('پیش‌نمایش تصویر آگهی')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    expect(contentMutate).toHaveBeenCalledWith(
      { id: 'r1', payload: expect.objectContaining({ advertiserName: 'برند نو', type: 'text-link', version: 2 }) },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('خطای آپلود تصویر و حالت انتظار ویرایش را نشان می‌دهد', async () => {
    mocks.updateContent.mockReturnValue(mutation(contentMutate, { isPending: true }))
    mocks.upload.mockReturnValue(mutation(uploadMutate, { isPending: true }))
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'در حال آپلود…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'حذف تصویر' })).toBeDisabled()
  })

  it('انتخاب گروهی را روی حداکثر ۵۰ ردیف محدود می‌کند', () => {
    const many = Array.from({ length: 51 }, (_, index) => ({ ...(baseRequest as Record<string, unknown>), id: `p${index}` }))
    mocks.requests.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: { items: many, hasMore: false, nextCursor: null, summary: { pending: 51, duplicates: 0, overdue: 0 } },
    })
    renderPage()
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    expect(screen.getByText(/۵۰ مورد انتخاب شده/)).toBeInTheDocument()
    expect(screen.getByText(/حداکثر ۵۰ ردیف/)).toBeInTheDocument()
  })

  it('اقدام گروهی تأیید، رد و اطلاعات را می‌فرستد', () => {
    const onSuccess = { onSuccess: expect.any(Function) }
    renderPage()
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    expect(screen.getByText(/مواردی که جایگاهشان پر است/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'اجرا' }))
    expect(bulkMutate).toHaveBeenCalledWith(
      { ids: ['r1', 'r2'], action: 'approve', note: undefined, reason: undefined },
      onSuccess,
    )

    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.change(screen.getByLabelText('اقدام'), { target: { value: 'reject' } })
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: 'other' } })
    fireEvent.change(screen.getByLabelText('توضیح'), { target: { value: 'دلیل' } })
    fireEvent.click(screen.getByRole('button', { name: 'اجرا' }))
    expect(bulkMutate).toHaveBeenLastCalledWith(
      { ids: ['r1', 'r2'], action: 'reject', note: 'دلیل', reason: 'other' },
      onSuccess,
    )

    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.change(screen.getByLabelText('اقدام'), { target: { value: 'needs_info' } })
    fireEvent.click(screen.getByRole('button', { name: 'اجرا' }))
    expect(bulkMutate).toHaveBeenLastCalledWith(
      { ids: ['r1', 'r2'], action: 'needs_info', note: undefined, reason: undefined },
      onSuccess,
    )
    act(() => bulkMutate.mock.calls[2][1].onSuccess())
    expect(screen.queryByText('اقدام گروهی')).not.toBeInTheDocument()
  })

  it('خطا و انتظار اقدام گروهی را نشان می‌دهد', () => {
    mocks.bulk.mockReturnValue(mutation(bulkMutate, { error: new Error('گروهی خطا'), isPending: true }))
    renderPage()
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    expect(screen.getByText('گروهی خطا')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال اجرا…' })).toBeDisabled()
  })

  it('پیش‌نمایش کامل و پیش‌نمایش بدون داده را نشان می‌دهد', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: /عنوان/ })[0])
    expect(screen.getByRole('dialog', { name: 'پیش‌نمایش آگهی' })).toBeInTheDocument()
    expect(screen.getByText('بنر تصویری')).toBeInTheDocument()
    expect(screen.getByText('https://a.se')).toBeInTheDocument()
    expect(screen.getAllByText('پیام').length).toBeGreaterThan(0)
    expect(screen.getByText('توضیح')).toBeInTheDocument()
    expect(screen.getAllByText('بالای خانه').length).toBeGreaterThan(0)

    fireEvent.click(screen.getAllByRole('button', { name: 'بستن' }).at(-1)!)
    fireEvent.click(screen.getAllByRole('button', { name: /برند/ })[0])
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    expect(screen.getByText('بعد از تماس تعیین می‌شود')).toBeInTheDocument()
  })

  it('همه مودال‌ها را می‌بندد و بازگشت‌های موفق را اجرا می‌کند', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    act(() => approveMutate.mock.calls[0][1].onSuccess())

    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))

    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    fireEvent.change(screen.getByLabelText('چه اطلاعاتی لازم است؟'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'ارسال به آگهی‌دهنده' }))
    act(() => needsMutate.mock.calls[0][1].onSuccess())

    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    fireEvent.change(screen.getByLabelText('جایگاه'), { target: { value: 'news-top' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    act(() => contentMutate.mock.calls[0][1].onSuccess())

    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    act(() => metaMutate.mock.calls[0][1].onSuccess())
    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'واگذاری عادلانه' }))
    act(() => fairMutate.mock.calls[0][1].onSuccess())

    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.click(screen.getByRole('button', { name: 'اجرا' }))
    act(() => bulkMutate.mock.calls[0][1].onSuccess())
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })

  it('کلیک انتخاب فایل را باز می‌کند و خطای آپلود را نشان می‌دهد', async () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    fireEvent.click(screen.getByRole('button', { name: 'جایگزینی فایل' }))
    expect(click).toHaveBeenCalled()
    const input = document.querySelector('.ad-image-picker input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onError(new Error('آپلود خطا')))
    expect(screen.getByText('آپلود خطا')).toBeInTheDocument()
  })

})

describe('شاخه‌های باقی‌ماندهٔ درخواست‌ها', () => {
  it('همه مودال‌ها را با Escape می‌بندد', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.keyDown(document, { key: 'Escape' })
  })

  it('در حالت ثبت، Escape مودال‌های در جریان را نمی‌بندد', () => {
    for (const key of ['approve', 'reject', 'needsInfo', 'updateContent', 'updateMeta', 'bulk'] as const) {
      mocks[key].mockReturnValue(mutation(vi.fn(), { isPending: true }))
    }
    mocks.fairAssign.mockReturnValue(mutation(fairMutate, { isPending: true }))
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'اطلاعات' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByLabelText('انتخاب همه موارد باز'))
    fireEvent.click(screen.getByRole('button', { name: 'اقدام گروهی' }))
    fireEvent.keyDown(document, { key: 'Escape' })
  })

  it('حالت خالی، صفحه بعد بدون نشانگر و جایگاه ناموجود را پوشش می‌دهد', () => {
    mocks.requests.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [], hasMore: true, nextCursor: null, summary: { pending: 0, duplicates: 0, overdue: 0 } } })
    const { rerender } = renderPage()
    expect(screen.getByText(/درخواستی با این فیلترها نیست/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    rerender(<MemoryRouter><AdRequestsPage /></MemoryRouter>)
  })

  it('مقادیر خالی را در تأیید، جایگزین، تضاد و ویرایش می‌پوشاند', () => {
    const bare = {
      ...(baseRequest as Record<string, unknown>),
      id: 'r9',
      title: '',
      placementLabel: null,
      imageWidth: null,
      imageHeight: null,
      targetUrl: null,
      contactName: '',
      agreedAmount: null,
      assignedTo: null,
    }
    mocks.requests.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [bare], hasMore: false, nextCursor: null, summary: { pending: 1, duplicates: 0, overdue: 0 } } })
    mocks.placements.mockReturnValue({ data: [{ code: 'news-top', label: 'بالای خانه', liveAds: 2, maxItems: 2, basePrice: null, imageRules: { banner: { aspectRatio: 3, minWidth: 600, minHeight: 200, tolerance: 0.15 }, 'sponsored-card': { aspectRatio: 16 / 9, minWidth: 480, minHeight: 270, tolerance: 0.15 } } }] })
    mocks.ads.mockReturnValue({ data: { items: [{ id: 'ad9', title: '', state: 'live' }] } })
    mocks.conflicts.mockReturnValue({ data: { basePrice: null, full: true, conflicts: [{ id: 'x', title: '', campaignName: 'کمپین جایگزین', endsAt: '2026-02-01T00:00:00Z' }] }, isPending: false })
    mocks.assignees.mockReturnValue({ data: undefined })
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    expect(screen.getByLabelText('مبلغ توافق‌شده (کرون)')).toHaveValue(null)
    expect(screen.getByText('جایگاه تعیین‌نشده')).toBeInTheDocument()
    expect(screen.getByText(/کمپین جایگزین/)).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'ad9' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })

    mocks.ads.mockReturnValue({ data: undefined })
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByLabelText('جایگاه')).toHaveValue('news-top')
    fireEvent.change(screen.getByLabelText('عرض تصویر'), { target: { value: '12' } })
    fireEvent.change(screen.getByLabelText('ارتفاع تصویر'), { target: { value: '13' } })
    fireEvent.change(screen.getByLabelText('عرض تصویر'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('ارتفاع تصویر'), { target: { value: '' } })
    fireEvent.keyDown(document, { key: 'Escape' })

    fireEvent.click(screen.getAllByRole('button', { name: 'واگذاری' })[0])
    expect(screen.getAllByText('بدون مسئول').length).toBeGreaterThan(0)
    expect(screen.queryByText(/ظرفیت هر عضو/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    expect(metaMutate).toHaveBeenCalledWith(
      { id: 'r9', payload: expect.objectContaining({ assignedTo: null, version: 2 }) },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    fireEvent.click(screen.getAllByRole('button', { name: /برند/ })[0])
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })

  it('رد بدون دلیل و توضیح و پیش‌نمایش بدون مقصد را می‌پوشاند', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'رد' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'رد درخواست' }))
    expect(rejectMutate).toHaveBeenCalledWith(
      { id: 'r1', note: null, reason: undefined, version: 2 },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getAllByRole('button', { name: /برند/ })[0])
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })
})

describe('تکمیل شاخه‌های درخواست‌ها', () => {
  it('ویرایش درخواست بدون جایگاه و نوع را باز می‌کند', () => {
    renderPage()
    mocks.placements.mockReturnValue({ data: undefined })
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[1])
    expect(screen.getByText('ویرایش محتوای درخواست')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
  })

  it('فیلتر وضعیت خالی، انتخاب دوباره و مبلغ خالی را می‌پوشاند', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: '' } })
    expect(mocks.requests).toHaveBeenLastCalledWith(expect.objectContaining({ status: undefined }))
    const box = screen.getByLabelText('انتخاب عنوان')
    fireEvent.click(box)
    fireEvent.click(box)
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.change(screen.getByLabelText('مبلغ توافق‌شده (کرون)'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    expect(approveMutate).toHaveBeenCalledWith(
      expect.objectContaining({ payload: expect.objectContaining({ agreedAmount: null }) }),
      expect.any(Object),
    )
  })
})

describe('ویرایش هم‌زمان با آپلود', () => {
  it('ویرایش‌های حین آپلود را با نتیجهٔ آپلود از بین نمی‌برد', async () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    const input = document.querySelector('.ad-image-picker input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())

    fireEvent.change(screen.getByLabelText('عنوان'), { target: { value: 'تیتر تازه' } })
    act(() => uploadMutate.mock.calls[0][1].onSuccess({ url: '/new.png', width: 50, height: 60 }))

    expect(screen.getByLabelText('عنوان')).toHaveValue('تیتر تازه')
    expect(screen.getByAltText('پیش‌نمایش تصویر آگهی')).toHaveAttribute('src', '/new.png')
  })
})

describe('میان‌برهای صف، فوکوس بعد از اقدام و نمایش ارسال‌های یک فرستنده', () => {
  it('j/k فوکوس را جابه‌جا می‌کنند و a/e دکمهٔ همان ردیف را می‌زنند', () => {
    renderPage()
    fireEvent.keyDown(document.body, { key: 'j' })
    const rows = document.querySelectorAll('.ad-requests-table tbody tr')
    expect(rows[0].querySelector('.table__actions .btn')).not.toBeNull()
    fireEvent.keyDown(document.body, { key: 'k' })
    // کلید همراه ctrl، کلید ناشناس و تایپ داخل فیلد نادیده گرفته می‌شوند
    fireEvent.keyDown(document.body, { key: 'e', ctrlKey: true })
    fireEvent.keyDown(document.body, { key: 'z' })
    fireEvent.keyDown(screen.getByLabelText('جست‌وجو'), { key: 'e' })
    expect(screen.queryByText('ویرایش محتوای درخواست')).not.toBeInTheDocument()

    fireEvent.keyDown(document.body, { key: 'e' })
    expect(screen.getByText('ویرایش محتوای درخواست')).toBeInTheDocument()
    // با دیالوگ باز میان‌برها غیرفعال‌اند
    fireEvent.keyDown(document.body, { key: 'r' })
    expect(screen.queryByText('رد درخواست', { selector: 'h2' })).not.toBeInTheDocument()
  })

  it('بعد از تأیید موفق، با رسیدن داده فوکوس به ردیف همان جایگاه برمی‌گردد', () => {
    const { rerender } = renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: 'تأیید' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    act(() => approveMutate.mock.calls[0][1].onSuccess())
    expect(screen.getByText(/تأیید و منتشر شد/)).toBeInTheDocument()
    const current = mocks.requests()
    mocks.requests.mockReturnValue({ ...current, data: { ...current.data, items: [...current.data.items] } })
    rerender(<MemoryRouter><AdRequestsPage /></MemoryRouter>)
    expect(document.activeElement?.closest('tr')).toBe(document.querySelector('.ad-requests-table tbody tr'))
  })

  it('در پیش‌نمایش ارسال تکراری، جست‌وجو روی نام همان فرستنده می‌رود', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('button', { name: /عنوان/ })[0])
    fireEvent.click(screen.getByRole('button', { name: 'نمایش همهٔ درخواست‌های این فرستنده' }))
    expect(screen.getByLabelText('جست‌وجو')).toHaveValue('برند')
    expect(screen.queryByText('پیش‌نمایش آگهی')).not.toBeInTheDocument()
  })
})
