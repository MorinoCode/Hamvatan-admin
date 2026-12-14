import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useAdminListingsCursor: vi.fn(),
  useApproveListing: vi.fn(),
  useRejectListing: vi.fn(),
  useAdminAds: vi.fn(),
  useDeleteAd: vi.fn(),
  useRestoreAd: vi.fn(),
  useUpdateAd: vi.fn(),
  useAdvertisers: vi.fn(),
  useCampaigns: vi.fn(),
  useExtendCampaign: vi.fn(),
  useExpiringCampaigns: vi.fn(),
  usePlacements: vi.fn(),
  useDebouncedValue: vi.fn((value: unknown) => value),
}))

vi.mock('@/hooks/useAdminListings', () => ({
  useAdminListingsCursor: mocks.useAdminListingsCursor,
  useApproveListing: mocks.useApproveListing,
  useRejectListing: mocks.useRejectListing,
}))
vi.mock('@/hooks/useAdminAds', () => ({
  useAdminAds: mocks.useAdminAds,
  useDeleteAd: mocks.useDeleteAd,
  useRestoreAd: mocks.useRestoreAd,
  useUpdateAd: mocks.useUpdateAd,
}))
vi.mock('@/hooks/useAdvertisers', () => ({ useAdvertisers: mocks.useAdvertisers }))
vi.mock('@/hooks/useCampaigns', () => ({ useCampaigns: mocks.useCampaigns, useExtendCampaign: mocks.useExtendCampaign }))
vi.mock('@/hooks/useAdOps', () => ({ useExpiringCampaigns: mocks.useExpiringCampaigns }))
vi.mock('@/hooks/usePlacements', () => ({ usePlacements: mocks.usePlacements }))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: mocks.useDebouncedValue }))
vi.mock('@/components/AdFormModal/AdFormModal', () => ({
  default: ({ open, ad, onClose }: { open: boolean; ad: unknown; onClose: () => void }) =>
    open ? <div>فرم تبلیغ {ad ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))

import ListingsPage from '@/pages/ListingsPage/ListingsPage'
import AdsPage from '@/pages/AdsPage/AdsPage'

const approveMutate = vi.fn()
const rejectMutate = vi.fn()
const deleteAdMutate = vi.fn()
const restoreAdMutate = vi.fn()
const updateAdMutate = vi.fn()
const extendMutate = vi.fn()

const listingBase = {
  id: 'l1',
  kind: 'classified',
  title: 'آگهی',
  description: 'd',
  status: 'pending_review',
  categoryLabel: 'دسته',
  cityLabel: '',
  contactName: '',
  contactEmail: 'a@b.se',
  contactPhone: '',
  companyName: '',
  employmentType: '',
  priceAmount: 100,
  priceType: 'fixed',
  salaryMin: null,
  salaryMax: null,
  imageUrl: '',
  duplicate: false,
  reviewNote: '',
  rejectionReason: '',
  reviewedAt: null,
  publishedAt: null,
  expiresAt: null,
  createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString(),
}

const adBase = {
  id: 'ad1',
  type: 'banner',
  title: 'تبلیغ',
  description: 'توضیح',
  sponsor: 'اسپانسر',
  imageUrl: '/img.png',
  imageWidth: 10,
  imageHeight: 10,
  targetUrl: 'https://example.com',
  ctaLabel: 'بیشتر',
  priority: 2,
  isActive: true,
  state: 'live',
  version: 1,
  deletedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  campaign: {
    id: 'c1',
    name: 'کمپین',
    status: 'active',
    startsAt: '2026-01-01T00:00:00Z',
    endsAt: '2026-02-01T00:00:00Z',
    budgetTotal: 100,
    version: 1,
  },
  advertiser: { id: 'adv', name: 'آگهی‌دهنده', websiteUrl: '', contactEmail: '' },
  placements: ['news-top'],
  waitlistedPlacements: [],
}

const expiringCampaign = {
  ...adBase.campaign,
  advertiserName: 'مشتری',
  advertiserId: 'adv',
  creativeCount: 1,
  activeCreativeCount: 1,
  endsInDays: 2,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) {
    if (mock !== mocks.useDebouncedValue) mock.mockReset()
  }
  mocks.useDebouncedValue.mockImplementation((value: unknown) => value)
  for (const fn of [approveMutate, rejectMutate, deleteAdMutate, restoreAdMutate, updateAdMutate, extendMutate]) fn.mockReset()
  mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, data: { items: [], hasMore: false, nextCursor: null }, isFetching: false })
  mocks.useApproveListing.mockReturnValue({ mutate: approveMutate, reset: vi.fn(), isPending: false, error: null })
  mocks.useRejectListing.mockReturnValue({ mutate: rejectMutate, reset: vi.fn(), isPending: false, error: null })
  mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useDeleteAd.mockReturnValue({ mutate: deleteAdMutate, isPending: false, error: null })
  mocks.useRestoreAd.mockReturnValue({ mutate: restoreAdMutate, isPending: false })
  mocks.useUpdateAd.mockReturnValue({ mutate: updateAdMutate, isPending: false, error: null })
  mocks.useAdvertisers.mockReturnValue({ data: { items: [{ id: 'adv', name: 'آگهی‌دهنده' }], total: 1 } })
  mocks.useCampaigns.mockReturnValue({ data: { items: [{ id: 'c1', name: 'کمپین' }], total: 1 } })
  mocks.useExtendCampaign.mockReturnValue({ mutate: extendMutate, isPending: false, error: null })
  mocks.useExpiringCampaigns.mockReturnValue({ data: { items: [] } })
  mocks.usePlacements.mockReturnValue({ data: [{ code: 'news-top', label: 'بالا' }] })
})

describe('ListingsPage', () => {
  const renderPage = () => render(<MemoryRouter><ListingsPage /></MemoryRouter>)

  it('ردیف‌های باز، ردشده و منتشرشده را با قیمت‌ها نشان می‌دهد', () => {
    const job = {
      ...listingBase,
      id: 'l2',
      kind: 'job',
      title: 'کار',
      salaryMin: 100,
      salaryMax: 200,
      companyName: 'شرکت',
      imageUrl: '/i.png',
      duplicate: true,
      status: 'rejected',
      rejectionReason: 'duplicate',
      reviewNote: 'یادداشت',
      contactPhone: '123',
      cityLabel: 'شهر',
    }
    const jobNoMax = { ...job, id: 'l3', salaryMax: null }
    const jobNoMin = { ...job, id: 'l4', salaryMin: null }
    const jobNone = { ...job, id: 'l5', salaryMin: null, salaryMax: null }
    const active = { ...listingBase, id: 'l6', status: 'active', publishedAt: '2026-01-01T00:00:00Z' }
    const rejectedUnknown = { ...job, id: 'l7', rejectionReason: 'other-x', contactName: 'نام' }
    const classifiedFree = { ...listingBase, id: 'l8', priceType: 'free' }
    const classifiedNego = { ...listingBase, id: 'l9', priceType: 'negotiable' }
    const classifiedNull = { ...listingBase, id: 'l10', priceAmount: null }
    mocks.useAdminListingsCursor.mockReturnValue({
      isPending: false,
      isError: false,
      isFetching: false,
      data: {
        items: [job, jobNoMax, jobNoMin, jobNone, active, rejectedUnknown, classifiedFree, classifiedNego, classifiedNull],
        hasMore: true,
        nextCursor: 'next',
        summary: { pending: 2, pendingClassified: 1, pendingJob: 1, duplicates: 1, oldestOpenAgeSeconds: 10 },
      },
    })
    renderPage()
    expect(screen.getAllByText('۱۰۰–۲۰۰ SEK').length).toBeGreaterThan(0)
    expect(screen.getAllByText('۱۰۰ SEK').length).toBeGreaterThan(0)
    expect(screen.getAllByText('۲۰۰ SEK').length).toBeGreaterThan(0)
    expect(screen.getAllByText('حقوق توافقی').length).toBeGreaterThan(0)
    expect(screen.getAllByText('رایگان').length).toBeGreaterThan(0)
    expect(screen.getAllByText('توافقی').length).toBe(2)
    expect(screen.getAllByText('تکراری').length).toBeGreaterThan(0)
    expect(screen.getAllByText('ثبت تکراری این فرستنده').length).toBeGreaterThan(0)
    expect(document.body.textContent).toContain('انتشار:')
    expect(screen.getAllByText(/تکراری$/).length).toBeGreaterThan(0)
    expect(document.querySelector('img.listings-thumb')).toHaveAttribute('src', '/i.png')
    expect(screen.getByText(/صف: ۲ در انتظار/)).toBeInTheDocument()
    expect(screen.getByText(/۱ تکراری/)).toBeInTheDocument()
    expect(screen.getAllByText('در انتظار بازبینی').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
    expect(mocks.useAdminListingsCursor).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'next' }))
  })

  it('تأیید با مدت نامعتبر و معتبر و حالت خطای سرور و انتظار', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [{ ...listingBase, duplicate: true }], hasMore: false, nextCursor: null } })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    expect(screen.getByText(/پیش‌تر آگهی مشابهی/)).toBeInTheDocument()
    const days = screen.getByLabelText('مدت انتشار (روز)')
    fireEvent.change(days, { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    expect(screen.getByText(/بین ۱ تا ۹۰ روز/)).toBeInTheDocument()
    expect(approveMutate).not.toHaveBeenCalled()
    fireEvent.change(days, { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید و انتشار' }))
    expect(approveMutate).toHaveBeenCalledWith(
      { kind: 'classified', id: 'l1', payload: { durationDays: 30 } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => (approveMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    expect(screen.queryByText(/بلافاصله در سایت منتشر می‌شود/)).not.toBeInTheDocument()
    unmount()

    mocks.useApproveListing.mockReturnValue({
      mutate: approveMutate,
      reset: vi.fn(),
      isPending: true,
      error: Object.assign(new Error('سرور'), { fields: { durationDays: 'خطای مدت' } }),
    })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    expect(screen.getByText('سرور')).toBeInTheDocument()
    expect(screen.getByText('خطای مدت')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال انتشار…' })).toBeDisabled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/بلافاصله در سایت منتشر می‌شود/)).toBeInTheDocument()
  })

  it('رد با دلیل خالی، بلند و معتبر را مدیریت می‌کند', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [listingBase], hasMore: false, nextCursor: null } })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.click(screen.getByRole('button', { name: 'رد آگهی' }))
    expect(screen.getByText(/دلیل رد را برای آگهی‌دهنده بنویسید/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('توضیح برای آگهی‌دهنده*'), { target: { value: 'x'.repeat(501) } })
    fireEvent.click(screen.getByRole('button', { name: 'رد آگهی' }))
    expect(screen.getByText(/حداکثر ۵۰۰/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('دلیل رد'), { target: { value: 'incomplete' } })
    fireEvent.change(screen.getByLabelText('توضیح برای آگهی‌دهنده*'), { target: { value: ' ناقص ' } })
    fireEvent.click(screen.getByRole('button', { name: 'رد آگهی' }))
    expect(rejectMutate).toHaveBeenCalledWith(
      { kind: 'classified', id: 'l1', payload: { note: 'ناقص', reason: 'incomplete' } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => (rejectMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    unmount()

    mocks.useRejectListing.mockReturnValue({
      mutate: rejectMutate,
      reset: vi.fn(),
      isPending: true,
      error: Object.assign(new Error('رد نشد'), { fields: { note: 'خطای یادداشت', reason: 'خطای دلیل' } }),
    })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    expect(screen.getByText('رد نشد')).toBeInTheDocument()
    expect(screen.getByText('خطای یادداشت')).toBeInTheDocument()
    expect(screen.getByText('خطای دلیل')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ثبت…' })).toBeDisabled()
  })

  it('حالت بارگذاری، خطا، خالی و فیلترها را پوشش می‌دهد', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: true, isError: false, isFetching: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت آگهی‌ها…')).toBeInTheDocument()
    unmount()
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), isFetching: false, data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    error.unmount()
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: true, data: { items: [], hasMore: false, nextCursor: null } })
    renderPage()
    expect(screen.getByText('آگهی‌ای با این فیلترها نیست')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    fireEvent.change(screen.getByLabelText('نوع آگهی'), { target: { value: 'job' } })
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('ترتیب'), { target: { value: 'newest' } })
    expect(mocks.useAdminListingsCursor).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'job', status: undefined, sort: 'newest', q: 'x' }),
    )
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
  })
})

describe('AdsPage', () => {
  const renderPage = () => render(<MemoryRouter><AdsPage /></MemoryRouter>)

  it('آگهی‌ها، جایگاه‌ها، صف انتظار و پیش‌نمایش را نشان می‌دهد', () => {
    mocks.useAdminAds.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [
          adBase,
          { ...adBase, id: 'ad2', state: 'archived', title: '', sponsor: '', placements: [], waitlistedPlacements: ['news-top'] },
          { ...adBase, id: 'ad3', placements: ['unknown'], targetUrl: null, isActive: false, imageUrl: '', description: '' },
          { ...adBase, id: 'ad4', placements: [], waitlistedPlacements: [], imageUrl: '', description: '', title: '' },
        ],
        total: 3,
      },
    })
    renderPage()
    expect(screen.getAllByText('(بدون عنوان)').length).toBeGreaterThan(0)
    expect(screen.getAllByText('بدون جایگاه').length).toBeGreaterThan(0)
    expect(screen.getByText(/صف انتظار/)).toBeInTheDocument()
    expect(screen.getByText('unknown')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'پیش‌نمایش' })[0])
    expect(screen.getByRole('dialog', { name: 'پیش‌نمایش آگهی' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'بیشتر' })[0]).toHaveAttribute('href', 'https://example.com')
    fireEvent.click(screen.getAllByRole('button', { name: 'بستن' }).at(-1)!)
    fireEvent.click(screen.getAllByRole('button', { name: 'پیش‌نمایش' })[2])
    expect(screen.getAllByText('بدون لینک (فقط نمایش)').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'بازیابی' }))
    expect(restoreAdMutate).toHaveBeenCalledWith('ad2')
  })

  it('ویرایش، خاموش/فعال، آرشیو و بازگردانی را مدیریت می‌کند', () => {
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [adBase], total: 1 } })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'ویرایش' }))
    expect(screen.getByText('فرم تبلیغ ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'خاموش' }))
    expect(updateAdMutate).toHaveBeenCalledWith({ id: 'ad1', payload: { isActive: false, version: 1 } })
    fireEvent.click(screen.getAllByRole('button', { name: 'آرشیو' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'آرشیو آگهی' }))
    expect(deleteAdMutate).toHaveBeenCalledWith('ad1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    act(() => (deleteAdMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    unmount()

    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [{ ...adBase, isActive: false }], total: 1 } })
    mocks.useDeleteAd.mockReturnValue({ mutate: deleteAdMutate, isPending: true, error: new Error('آرشیو') })
    mocks.useUpdateAd.mockReturnValue({ mutate: updateAdMutate, isPending: true, error: new Error('وضعیت') })
    renderPage()
    expect(screen.getAllByText(/وضعیت/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'فعال' })).toBeDisabled()
    fireEvent.click(screen.getAllByRole('button', { name: 'آرشیو' })[0])
    expect(screen.getByRole('button', { name: 'در حال آرشیو…' })).toBeDisabled()
    expect(screen.getAllByText('آرشیو').length).toBeGreaterThan(0)
  })

  it('کمپین‌های در حال اتمام را با وضعیت‌های مختلف نشان می‌دهد', () => {
    mocks.useExpiringCampaigns.mockReturnValue({
      data: {
        items: [
          expiringCampaign,
          { ...expiringCampaign, id: 'c2', endsInDays: -2 },
          { ...expiringCampaign, id: 'c3', endsInDays: 9 },
          { ...expiringCampaign, id: 'c4', endsInDays: null },
        ],
      },
    })
    mocks.useExtendCampaign.mockReturnValue({ mutate: extendMutate, isPending: false, error: new Error('تمدید') })
    renderPage()
    expect(screen.getByText('۲ روز مانده')).toBeInTheDocument()
    expect(screen.getByText('۲ روز پیش تمام شد')).toBeInTheDocument()
    expect(screen.getByText('۹ روز مانده')).toBeInTheDocument()
    expect(screen.getByText('۰ روز مانده')).toBeInTheDocument()
    expect(screen.getByText('تمدید')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'تمدید ۷ روز' })[0])
    expect(extendMutate).toHaveBeenCalledWith({ id: 'c1', days: 7, version: 1 })
  })

  it('بارگذاری، خطا، خالی، آرشیو فیلتر و نبود آگهی‌دهنده را پوشش می‌دهد', () => {
    mocks.useAdminAds.mockReturnValue({ isPending: true, isError: false, data: undefined })
    mocks.useAdvertisers.mockReturnValue({ data: { items: [], total: 0 } })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت آگهی‌ها…')).toBeInTheDocument()
    expect(screen.getByText(/اول یک آگهی‌دهنده/)).toBeInTheDocument()
    unmount()
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    error.unmount()
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    mocks.useAdvertisers.mockReturnValue({ data: { items: [{ id: 'adv', name: 'a' }], total: 1 } })
    mocks.useCampaigns.mockReturnValue({ data: { items: [], total: 0 } })
    renderPage()
    expect(screen.getByText('آگهی‌ای با این فیلترها نیست')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'تبلیغ جدید' }).every((b) => b.hasAttribute('disabled'))).toBe(true)
    const archive = screen.getByRole('button', { name: 'آرشیوها' })
    fireEvent.click(archive)
    expect(archive).toHaveTextContent('بازگشت به فعال')
    fireEvent.click(archive)
    expect(archive).toHaveTextContent('آرشیوها')
  })

  it('فیلترها و ساخت جدید را تغییر می‌دهد', () => {
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    fireEvent.change(screen.getByLabelText('جایگاه'), { target: { value: 'news-top' } })
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'live' } })
    expect(mocks.useAdminAds).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'x', placement: 'news-top', state: 'live' }),
    )
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getAllByRole('button', { name: 'تبلیغ جدید' })[0])
    expect(screen.getByText('فرم تبلیغ ساخت')).toBeInTheDocument()
  })
})

describe('باقی‌مانده فهرست آگهی‌ها و تبلیغات', () => {
  it('سن بیش از یک روز، لغو تأیید و لغو رد را پوشش می‌دهد', () => {
    const old = { ...listingBase, id: 'old', createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString() }
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [old], hasMore: false, nextCursor: null } })
    render(<MemoryRouter><ListingsPage /></MemoryRouter>)
    expect(screen.getByText('۳ روز')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })

  it('رد در حال ثبت با Escape بسته نمی‌شود', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [listingBase], hasMore: false, nextCursor: null } })
    mocks.useRejectListing.mockReturnValue({ mutate: rejectMutate, reset: vi.fn(), isPending: true, error: null })
    render(<MemoryRouter><ListingsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/منتشر نمی‌شود/)).toBeInTheDocument()
  })

  it('فرم تبلیغ و آرشیو را می‌بندد', () => {
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [adBase], total: 1 } })
    render(<MemoryRouter><AdsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'ویرایش' }))
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'آرشیو' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })
})

describe('شاخه‌های باقی‌ماندهٔ تبلیغات', () => {
  it('پیش‌نمایش با ابعاد خالی، اسپانسر و متن دکمهٔ خالی را نشان می‌دهد', () => {
    const bare = { ...adBase, imageWidth: null, imageHeight: null, sponsor: '', ctaLabel: '' }
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [bare], total: 1 } })
    render(<MemoryRouter><AdsPage /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'پیش‌نمایش' })[0])
    expect(screen.getAllByRole('link', { name: 'https://example.com' }).length).toBeGreaterThan(0)
    expect(screen.getAllByText('آگهی‌دهنده').length).toBeGreaterThan(0)
  })

  it('قالب ناسازگار جایگاه را هشدار می‌دهد و نبود داده را تحمل می‌کند', () => {
    const bad = { ...adBase, type: 'text-link', placements: ['news-top'] }
    mocks.useAdminAds.mockReturnValue({ isPending: false, isError: false, data: { items: [bad], total: 1 } })
    mocks.usePlacements.mockReturnValue({ data: undefined })
    mocks.useAdvertisers.mockReturnValue({ data: undefined })
    mocks.useCampaigns.mockReturnValue({ data: undefined })
    render(<MemoryRouter><AdsPage /></MemoryRouter>)
    expect(screen.getByTitle('قالب این آگهی در این جایگاه نمایش داده نمی‌شود')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ویرایش' }))
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'آرشیو' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
  })
})

describe('شاخه‌های باقی‌ماندهٔ آگهی‌ها', () => {
  it('رد بدون دلیل و Escape تأیید و رد را می‌پوشاند', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [listingBase], hasMore: false, nextCursor: null } })
    render(<MemoryRouter><ListingsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.change(screen.getByLabelText('توضیح برای آگهی‌دهنده*'), { target: { value: 'ناقص' } })
    fireEvent.click(screen.getByRole('button', { name: 'رد آگهی' }))
    expect(rejectMutate).toHaveBeenCalledWith(
      { kind: 'classified', id: 'l1', payload: { note: 'ناقص', reason: undefined } },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('در حالت ثبت Escape مودال‌ها را نمی‌بندد', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [listingBase], hasMore: false, nextCursor: null } })
    mocks.useApproveListing.mockReturnValue({ mutate: approveMutate, reset: vi.fn(), isPending: true, error: null })
    mocks.useRejectListing.mockReturnValue({ mutate: rejectMutate, reset: vi.fn(), isPending: true, error: null })
    render(<MemoryRouter><ListingsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'تأیید' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/بلافاصله در سایت منتشر می‌شود/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByText(/منتشر نمی‌شود/)).toBeInTheDocument()
  })

  it('صفحه بعد بدون نشانگر را می‌زند', () => {
    mocks.useAdminListingsCursor.mockReturnValue({ isPending: false, isError: false, isFetching: false, data: { items: [listingBase], hasMore: true, nextCursor: null } })
    render(<MemoryRouter><ListingsPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'بعدی' }))
  })
})
