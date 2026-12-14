import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useAdvertisers: vi.fn(),
  useCampaigns: vi.fn(),
  useDuplicateCampaign: vi.fn(),
  useExtendCampaign: vi.fn(),
  useAdminBusinesses: vi.fn(),
  useBusinessOptions: vi.fn(),
  useSetBusinessPublished: vi.fn(),
  useDeleteBusiness: vi.fn(),
  useAdminClassifieds: vi.fn(),
  useClassifiedOptions: vi.fn(),
  useDeleteClassified: vi.fn(),
  useDebouncedValue: vi.fn((value: unknown) => value),
}))

vi.mock('@/hooks/useAdvertisers', () => ({ useAdvertisers: mocks.useAdvertisers }))
vi.mock('@/hooks/useCampaigns', () => ({
  useCampaigns: mocks.useCampaigns,
  useDuplicateCampaign: mocks.useDuplicateCampaign,
  useExtendCampaign: mocks.useExtendCampaign,
}))
vi.mock('@/hooks/useAdminBusinesses', () => ({
  useAdminBusinesses: mocks.useAdminBusinesses,
  useBusinessOptions: mocks.useBusinessOptions,
  useSetBusinessPublished: mocks.useSetBusinessPublished,
  useDeleteBusiness: mocks.useDeleteBusiness,
}))
vi.mock('@/hooks/useAdminClassifieds', () => ({
  useAdminClassifieds: mocks.useAdminClassifieds,
  useClassifiedOptions: mocks.useClassifiedOptions,
  useDeleteClassified: mocks.useDeleteClassified,
}))
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: mocks.useDebouncedValue }))
vi.mock('@/components/AdvertiserFormModal/AdvertiserFormModal', () => ({
  default: ({ open, advertiser, onClose }: { open: boolean; advertiser: unknown; onClose: () => void }) =>
    open ? <div>فرم آگهی‌دهنده {advertiser ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))
vi.mock('@/components/CampaignFormModal/CampaignFormModal', () => ({
  default: ({ open, campaign, onClose }: { open: boolean; campaign: unknown; onClose: () => void }) =>
    open ? <div>فرم کمپین {campaign ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))
vi.mock('@/components/BusinessFormModal/BusinessFormModal', () => ({
  default: ({ open, business, onClose }: { open: boolean; business: unknown; onClose: () => void }) =>
    open ? <div>فرم کسب‌وکار {business ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))
vi.mock('@/components/ClassifiedFormModal/ClassifiedFormModal', () => ({
  default: ({ open, item, onClose }: { open: boolean; item: unknown; onClose: () => void }) =>
    open ? <div>فرم متفرقه {item ? 'ویرایش' : 'ساخت'}<button onClick={onClose}>بستن فرم</button></div> : null,
}))

import AdvertisersPage from '@/pages/AdvertisersPage/AdvertisersPage'
import BusinessesPage from '@/pages/BusinessesPage/BusinessesPage'
import ClassifiedsPage from '@/pages/ClassifiedsPage/ClassifiedsPage'

const duplicateMutate = vi.fn()
const extendMutate = vi.fn()
const publishMutate = vi.fn()
const deleteBusinessMutate = vi.fn()
const deleteClassifiedMutate = vi.fn()

const advertiser = {
  id: 'adv1',
  name: 'مشتری',
  contactEmail: '',
  websiteUrl: 'https://example.com',
  campaignCount: 2,
  creativeCount: 3,
  createdAt: '2026-01-01T00:00:00Z',
}

const campaign = {
  id: 'c1',
  advertiserId: 'adv1',
  advertiserName: 'مشتری',
  name: 'کمپین',
  status: 'active',
  startsAt: '2026-01-01T00:00:00Z',
  endsAt: '2026-02-01T00:00:00Z',
  budgetTotal: null,
  creativeCount: 3,
  activeCreativeCount: 2,
  version: 1,
  endsInDays: 3,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

const business = {
  id: 'b1',
  slug: 'shop',
  name: 'فروشگاه من',
  tagline: '',
  description: '',
  categoryId: 'cat',
  categoryLabel: '',
  cityId: 'city',
  cityLabel: '',
  contactEmail: '',
  contactPhone: '',
  websiteUrl: '',
  logoUrl: '',
  isPublished: true,
  publishedAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

const classified = {
  id: 'cl1',
  slug: 'item',
  title: 'کالا',
  description: '',
  categorySlug: 'cat',
  categoryLabel: 'دسته',
  citySlug: null,
  cityLabel: 'شهر',
  priceType: 'per_month',
  priceAmount: 100,
  currency: 'SEK',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  status: 'active',
  publishedAt: '2026-01-01T00:00:00Z',
  expiresAt: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) {
    if (mock !== mocks.useDebouncedValue) mock.mockReset()
  }
  mocks.useDebouncedValue.mockImplementation((value: unknown) => value)
  duplicateMutate.mockReset()
  extendMutate.mockReset()
  publishMutate.mockReset()
  deleteBusinessMutate.mockReset()
  deleteClassifiedMutate.mockReset()
  mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useCampaigns.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useDuplicateCampaign.mockReturnValue({ mutate: duplicateMutate, isPending: false })
  mocks.useExtendCampaign.mockReturnValue({ mutate: extendMutate, isPending: false })
  mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useBusinessOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [{ slug: 'cat', name: 'دسته' }], cities: [] } })
  mocks.useSetBusinessPublished.mockReturnValue({ mutate: publishMutate, isPending: false, error: null })
  mocks.useDeleteBusiness.mockReturnValue({ mutate: deleteBusinessMutate, isPending: false, error: null })
  mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
  mocks.useClassifiedOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [{ slug: 'cat', label: 'دسته' }], cities: [] } })
  mocks.useDeleteClassified.mockReturnValue({ mutate: deleteClassifiedMutate, isPending: false, error: null })
})

describe('AdvertisersPage', () => {
  const renderPage = () => render(<MemoryRouter><AdvertisersPage /></MemoryRouter>)

  it('آگهی‌دهنده، کمپین و فرم‌ها را نشان می‌دهد', () => {
    mocks.useAdvertisers.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [advertiser], total: 1 },
    })
    mocks.useCampaigns.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [campaign], total: 1 },
    })
    renderPage()
    expect(screen.getAllByText('مشتری').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('https://example.com')).toBeInTheDocument()
    expect(screen.getAllByText('کمپین').length).toBeGreaterThan(0)
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('فرم آگهی‌دهنده ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[1])
    expect(screen.getByText('فرم کمپین ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'کپی' })[0])
    expect(duplicateMutate).toHaveBeenCalledWith('c1')
    fireEvent.click(screen.getAllByRole('button', { name: '+۳۰ روز' })[0])
    expect(extendMutate).toHaveBeenCalledWith({ id: 'c1', days: 30, version: 1 })
    fireEvent.click(screen.getAllByRole('button', { name: 'کمپین جدید' })[0])
    expect(screen.getByText('فرم کمپین ساخت')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'آگهی‌دهنده جدید' }))
    expect(screen.getByText('فرم آگهی‌دهنده ساخت')).toBeInTheDocument()
  })

  it('بارگذاری، خطا و خالی هر دو فهرست را پوشش می‌دهد', () => {
    mocks.useAdvertisers.mockReturnValue({ isPending: true, isError: false, data: undefined })
    mocks.useCampaigns.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت آگهی‌دهندگان…')).toBeInTheDocument()
    unmount()

    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: true, error: new Error('آگهی‌دهنده'), data: undefined })
    mocks.useCampaigns.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const second = renderPage()
    expect(screen.getAllByText(/آگهی‌دهنده/).length).toBeGreaterThan(0)
    expect(screen.getByText('در حال دریافت کمپین‌ها…')).toBeInTheDocument()
    second.unmount()

    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    mocks.useCampaigns.mockReturnValue({ isPending: false, isError: true, error: new Error('کمپین'), data: undefined })
    renderPage()
    expect(screen.getAllByText(/کمپین/).length).toBeGreaterThan(0)
    expect(screen.getByText('هنوز آگهی‌دهنده‌ای ثبت نشده')).toBeInTheDocument()
  })

  it('فیلتر آگهی‌دهنده و ساخت کمپین از ردیف را مدیریت می‌کند', () => {
    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [advertiser], total: 1 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('فیلتر آگهی‌دهنده'), { target: { value: 'adv1' } })
    expect(mocks.useCampaigns).toHaveBeenLastCalledWith(expect.objectContaining({ advertiserId: 'adv1' }))
    const campaignButtons = screen.getAllByRole('button', { name: 'کمپین جدید' })
    expect(campaignButtons.length).toBe(3)
    fireEvent.click(campaignButtons[1])
    expect(screen.getByText('فرم کمپین ساخت')).toBeInTheDocument()
  })
})

describe('BusinessesPage', () => {
  const renderPage = () => render(<MemoryRouter><BusinessesPage /></MemoryRouter>)

  it('ردیف منتشرشده و پیش‌نویس با لوگو و حروف اول را نشان می‌دهد', () => {
    mocks.useAdminBusinesses.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [
          business,
          { ...business, id: 'b2', name: 'تک', logoUrl: '/logo.png', isPublished: false },
        ],
        total: 2,
      },
    })
    renderPage()
    expect(screen.getByRole('link', { name: /مشاهده در سایت/ })).toHaveAttribute(
      'href',
      'http://localhost:5180/businesses/shop',
    )
    expect(screen.getByText('در سایت منتشر نشده')).toBeInTheDocument()
    expect(screen.getByAltText('')).toHaveAttribute('src', '/logo.png')
    expect(Array.from(document.querySelectorAll('.businesses-identity__avatar')).map((el) => el.textContent)).toEqual(['فم'])
    fireEvent.click(screen.getByRole('button', { name: 'انتشار' }))
    expect(publishMutate).toHaveBeenCalledWith({ id: 'b2', isPublished: true })
    fireEvent.click(screen.getByRole('button', { name: 'لغو انتشار' }))
    expect(publishMutate).toHaveBeenCalledWith({ id: 'b1', isPublished: false })
  })

  it('فرم‌ها، خطای انتشار و حذف را مدیریت می‌کند', () => {
    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [business], total: 1 } })
    mocks.useSetBusinessPublished.mockReturnValue({ mutate: publishMutate, isPending: true, error: new Error('انتشار') })
    mocks.useDeleteBusiness.mockReturnValue({ mutate: deleteBusinessMutate, isPending: true, error: new Error('حذف') })
    renderPage()
    expect(screen.getAllByText(/انتشار/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('فرم کسب‌وکار ویرایش')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    expect(screen.getByRole('button', { name: 'در حال حذف…' })).toBeDisabled()
    expect(screen.getAllByText('حذف').length).toBeGreaterThan(0)
  })

  it('حذف موفق، حالت خالی، بارگذاری و خطا را پوشش می‌دهد', () => {
    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [business], total: 1 } })
    const { unmount } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    fireEvent.click(screen.getByRole('button', { name: 'حذف قطعی' }))
    expect(deleteBusinessMutate).toHaveBeenCalledWith('b1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    act(() => (deleteBusinessMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
    expect(screen.queryByText(/از دیتابیس حذف می‌شود/)).not.toBeInTheDocument()
    unmount()

    mocks.useAdminBusinesses.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const loading = renderPage()
    expect(screen.getByText('در حال دریافت کسب‌وکارها…')).toBeInTheDocument()
    loading.unmount()

    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    mocks.useBusinessOptions.mockReturnValue({ isPending: false, isError: true, error: new Error('گزینه'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    expect(screen.getByText(/گزینه/)).toBeInTheDocument()
    error.unmount()

    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    mocks.useBusinessOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [] } })
    renderPage()
    expect(screen.getByText('کسب‌وکاری با این فیلترها نیست')).toBeInTheDocument()
    expect(screen.getByText(/هیچ دسته‌بندی کسب‌وکاری/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'کسب‌وکار جدید' }).every((b) => b.hasAttribute('disabled'))).toBe(true)
  })

  it('فیلترها و ساخت جدید را تغییر می‌دهد', () => {
    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    expect(mocks.useAdminBusinesses).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'x' }))
    fireEvent.change(screen.getByLabelText('دسته'), { target: { value: 'cat' } })
    expect(mocks.useAdminBusinesses).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'cat' }))
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'draft' } })
    expect(mocks.useAdminBusinesses).toHaveBeenLastCalledWith(expect.objectContaining({ state: 'draft' }))
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getAllByRole('button', { name: 'کسب‌وکار جدید' })[0])
    expect(screen.getByText('فرم کسب‌وکار ساخت')).toBeInTheDocument()
  })
})

describe('ClassifiedsPage', () => {
  const renderPage = () => render(<MemoryRouter><ClassifiedsPage /></MemoryRouter>)

  it('قیمت‌ها و ردیف‌ها را نشان می‌دهد', () => {
    mocks.useAdminClassifieds.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        items: [
          classified,
          { ...classified, id: 'c2', priceType: 'free', priceAmount: null },
          { ...classified, id: 'c3', priceType: 'negotiable', priceAmount: 10 },
          { ...classified, id: 'c4', priceType: 'fixed', priceAmount: null },
          { ...classified, id: 'c5', status: 'draft', contactName: 'علی', categoryLabel: '', cityLabel: '', publishedAt: null },
        ],
        total: 5,
      },
    })
    renderPage()
    expect(screen.getAllByText(/۱۰۰ SEK در ماه/).length).toBeGreaterThan(0)
    expect(screen.getByText('رایگان')).toBeInTheDocument()
    expect(screen.getAllByText('توافقی').length).toBe(2)
    expect(screen.getByText('علی')).toBeInTheDocument()
    expect(screen.getByText('در سایت منتشر نشده')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'ویرایش' })[0])
    expect(screen.getByText('فرم متفرقه ویرایش')).toBeInTheDocument()
  })

  it('حذف موفق و در جریان/خطا را مدیریت می‌کند', () => {
    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [classified], total: 1 } })
    mocks.useDeleteClassified.mockReturnValue({ mutate: deleteClassifiedMutate, isPending: true, error: new Error('حذف') })
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'حذف' }))
    expect(screen.getByRole('button', { name: 'در حال حذف…' })).toBeDisabled()
    expect(screen.getAllByText('حذف').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(screen.queryByText(/از دیتابیس حذف می‌شود/)).not.toBeInTheDocument()
  })

  it('بارگذاری، خطا، خالی و نبود دسته را پوشش می‌دهد', () => {
    mocks.useAdminClassifieds.mockReturnValue({ isPending: true, isError: false, data: undefined })
    const { unmount } = renderPage()
    expect(screen.getByText('در حال دریافت آگهی‌های متفرقه…')).toBeInTheDocument()
    unmount()

    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: true, error: new Error('قطع'), data: undefined })
    mocks.useClassifiedOptions.mockReturnValue({ isPending: false, isError: true, error: new Error('گزینه'), data: undefined })
    const error = renderPage()
    expect(screen.getByText(/قطع/)).toBeInTheDocument()
    expect(screen.getByText(/گزینه/)).toBeInTheDocument()
    error.unmount()

    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    mocks.useClassifiedOptions.mockReturnValue({ isPending: false, isError: false, data: { categories: [] } })
    renderPage()
    expect(screen.getByText('آگهی متفرقه‌ای با این فیلترها نیست')).toBeInTheDocument()
    expect(screen.getByText(/هیچ دسته‌ای برای آگهی متفرقه/)).toBeInTheDocument()
  })

  it('فیلترها، صفحه‌بندی و ساخت جدید را تغییر می‌دهد', () => {
    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    renderPage()
    fireEvent.change(screen.getByLabelText('جست‌وجو'), { target: { value: 'x' } })
    expect(mocks.useAdminClassifieds).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'x' }))
    fireEvent.change(screen.getByLabelText('دسته'), { target: { value: 'cat' } })
    expect(mocks.useAdminClassifieds).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'cat' }))
    fireEvent.change(screen.getByLabelText('وضعیت'), { target: { value: 'active' } })
    expect(mocks.useAdminClassifieds).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'active' }))
    fireEvent.submit(screen.getByLabelText('جست‌وجو').closest('form')!)
    fireEvent.click(screen.getAllByRole('button', { name: 'آگهی متفرقه جدید' })[0])
    expect(screen.getByText('فرم متفرقه ساخت')).toBeInTheDocument()
  })
})

describe('بستن فرم‌ها و حذف صفحات تجاری', () => {
  it('آگهی‌دهنده: خالی، ردیف، فرم و بستن', () => {
    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [], total: 0 } })
    const { unmount } = render(<MemoryRouter><AdvertisersPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'افزودن آگهی‌دهنده' }))
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    unmount()

    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [advertiser], total: 1 } })
    render(<MemoryRouter><AdvertisersPage /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'کمپین جدید' }).at(-1)!)
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
  })

  it('کسب‌وکار: فرم و حذف را می‌بندد', () => {
    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [business], total: 1 } })
    render(<MemoryRouter><BusinessesPage /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'کسب‌وکار جدید' }))
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })

  it('متفرقه: فرم و حذف را می‌بندد', () => {
    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [classified], total: 1 } })
    render(<MemoryRouter><ClassifiedsPage /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'آگهی متفرقه جدید' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
  })
})

describe('شاخه‌های باقی‌ماندهٔ صفحات تجاری', () => {
  it('ردیف کمپین با بودجه و بازکردن فرم برای آگهی‌دهنده را می‌پوشاند', () => {
    mocks.useAdvertisers.mockReturnValue({ isPending: false, isError: false, data: { items: [advertiser], total: 1 } })
    mocks.useCampaigns.mockReturnValue({ isPending: false, isError: false, data: { items: [{ ...campaign, budgetTotal: 1000 }], total: 1 } })
    render(<MemoryRouter><AdvertisersPage /></MemoryRouter>)
    expect(document.body.textContent).toMatch(/۱.۰۰۰/)
    const campaignButtons = screen.getAllByRole('button', { name: 'کمپین جدید' })
    expect(campaignButtons.length).toBe(3)
    fireEvent.click(campaignButtons[1])
    expect(screen.getByText('فرم کمپین ساخت')).toBeInTheDocument()
  })

  it('حذف کسب‌وکار را با Escape می‌بندد', () => {
    mocks.useAdminBusinesses.mockReturnValue({ isPending: false, isError: false, data: { items: [business], total: 1 } })
    render(<MemoryRouter><BusinessesPage /></MemoryRouter>)
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByText(/حذف قطعی/)).not.toBeInTheDocument()
  })

  it('قیمت ثابت، حذف قطعی و Escape آگهی متفرقه را می‌پوشاند', () => {
    mocks.useAdminClassifieds.mockReturnValue({ isPending: false, isError: false, data: { items: [{ ...classified, priceType: 'fixed' }], total: 1 } })
    render(<MemoryRouter><ClassifiedsPage /></MemoryRouter>)
    expect(document.body.textContent).not.toContain(' در ماه')
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getAllByRole('button', { name: 'حذف' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'حذف قطعی' }))
    expect(deleteClassifiedMutate).toHaveBeenCalledWith('cl1', expect.objectContaining({ onSuccess: expect.any(Function) }))
    act(() => (deleteClassifiedMutate.mock.calls[0][1] as { onSuccess: () => void }).onSuccess())
  })
})
