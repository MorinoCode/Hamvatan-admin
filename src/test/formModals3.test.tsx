import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createAd: vi.fn(),
  updateAd: vi.fn(),
  uploadImage: vi.fn(),
  availability: vi.fn(),
  inspectImage: vi.fn(),
}))

vi.mock('@/hooks/useAdminAds', () => ({
  useCreateAd: mocks.createAd,
  useUpdateAd: mocks.updateAd,
  useUploadAdImage: mocks.uploadImage,
}))
vi.mock('@/hooks/useAdOps', () => ({ useAdAvailability: mocks.availability }))
vi.mock('@/lib/creativeImage', () => {
  class AdImageError extends Error {}
  return { AD_IMAGE_ACCEPT: 'image/png', AdImageError, inspectAdImage: mocks.inspectImage }
})

import AdFormModal from '@/components/AdFormModal/AdFormModal'
import { AdImageError } from '@/lib/creativeImage'

const createAd = vi.fn()
const updateAdFn = vi.fn()
const uploadMutate = vi.fn()

const mutation = (mutate = vi.fn(), extra: Record<string, unknown> = {}) => ({
  mutate,
  isPending: false,
  error: null,
  ...extra,
})

const advertisers = [
  { id: 'a1', name: 'آگهی‌دهنده' },
  { id: 'a2', name: 'دیگری' },
] as never
const campaigns = [
  {
    id: 'c1',
    advertiserId: 'a1',
    name: 'کمپین',
    startsAt: '2026-01-01T00:00:00.000Z',
    endsAt: '2026-02-01T00:00:00.000Z',
    status: 'active',
    version: 1,
    budgetTotal: null,
  },
  {
    id: 'c2',
    advertiserId: 'a2',
    name: 'کمپین دو',
    startsAt: '2026-01-01T00:00:00.000Z',
    endsAt: '2026-02-01T00:00:00.000Z',
    status: 'draft',
    version: 1,
    budgetTotal: null,
  },
] as never
const placements = [
  { code: 'news-top', label: 'بالای خانه' },
  { code: 'new-place', label: 'جایگاه تازه' },
] as never

const ad = {
  id: 'ad1',
  type: 'banner',
  title: 'تبلیغ',
  description: 'توضیح',
  sponsor: 'اسپانسر',
  imageUrl: 'https://a.se/i.png',
  imageWidth: 100,
  imageHeight: 50,
  targetUrl: 'https://a.se',
  ctaLabel: 'کلیک',
  priority: 3,
  isActive: true,
  state: 'live',
  version: 4,
  campaign: campaigns[0],
  advertiser: advertisers[0],
  placements: ['news-top'],
  waitlistedPlacements: [],
} as never

beforeEach(() => {
  for (const fn of [createAd, updateAdFn, uploadMutate]) fn.mockReset()
  mocks.createAd.mockReturnValue(mutation(createAd))
  mocks.updateAd.mockReturnValue(mutation(updateAdFn))
  mocks.uploadImage.mockReturnValue(mutation(uploadMutate))
  mocks.availability.mockReturnValue({ data: { placements: [] }, isPending: false, isError: false })
  mocks.inspectImage.mockReset().mockResolvedValue({ width: 10, height: 10 })
})

describe('AdFormModal', () => {
  const renderNew = (props: Record<string, unknown> = {}) =>
    render(
      <AdFormModal
        open
        ad={null}
        advertisers={advertisers}
        campaigns={campaigns}
        placements={placements}
        onClose={vi.fn()}
        {...props}
      />,
    )

  it('بدون آگهی‌دهنده، کمپین و جایگاه خطا می‌دهد', () => {
    renderNew({ advertisers: [], campaigns: [], placements: [] })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('آگهی‌دهنده را انتخاب کنید')).toBeInTheDocument()
    expect(screen.getByText('کمپین را انتخاب کنید')).toBeInTheDocument()
    expect(screen.getByText('حداقل یک جایگاه انتخاب کنید')).toBeInTheDocument()
    expect(screen.getByText(/هیچ جایگاهی ثبت نشده/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'فقط جایگاه‌های خالی' })).toBeDisabled()
    expect(createAd).not.toHaveBeenCalled()
  })

  it('کمپین‌ها را بر اساس آگهی‌دهنده فیلتر می‌کند و آگهی کامل می‌سازد', () => {
    const onClose = vi.fn()
    renderNew({ onClose })
    fireEvent.change(screen.getByLabelText('آگهی‌دهنده', { exact: false }), { target: { value: 'a2' } })
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c2' } })
    fireEvent.change(screen.getByLabelText('عنوان', { exact: false }), { target: { value: ' تیتر ' } })
    fireEvent.change(screen.getByLabelText('نام نمایشی اسپانسر', { exact: false }), { target: { value: ' اسپانسر ' } })
    fireEvent.change(screen.getByLabelText('توضیح کوتاه', { exact: false }), { target: { value: ' توضیح ' } })
    fireEvent.change(screen.getByLabelText('نشانی مقصد', { exact: false }), { target: { value: 'https://x.se' } })
    fireEvent.change(screen.getByLabelText('متن دکمه (اختیاری)', { exact: false }), { target: { value: ' برو ' } })
    fireEvent.change(screen.getByLabelText('اولویت', { exact: false }), { target: { value: '5' } })
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    fireEvent.click(screen.getByRole('checkbox', { name: /بالای خانه/ }))
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(createAd).toHaveBeenCalledWith(
      expect.objectContaining({
        campaignId: 'c2',
        title: 'تیتر',
        sponsor: 'اسپانسر',
        description: 'توضیح',
        targetUrl: 'https://x.se',
        ctaLabel: 'برو',
        priority: 5,
        isActive: false,
        placementCodes: ['news-top'],
        imageUrl: null,
        imageWidth: null,
        imageHeight: null,
        queue: undefined,
      }),
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => createAd.mock.calls[0][1].onSuccess())
    expect(onClose).toHaveBeenCalled()
  })

  it('تصویر بدون ابعاد را رد می‌کند و لینک متنی تصویر را پنهان می‌کند', () => {
    renderNew()
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c1' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /بالای خانه/ }))
    fireEvent.change(screen.getByLabelText('یا نشانی تصویر', { exact: false }), { target: { value: 'https://a.se/i.png' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('عرض و ارتفاع تصویر را وارد کنید')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('عرض تصویر (px)', { exact: false }), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('ارتفاع تصویر (px)', { exact: false }), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText('قالب نمایش', { exact: false }), { target: { value: 'text-link' } })
    expect(screen.queryByLabelText('یا نشانی تصویر', { exact: false })).not.toBeInTheDocument()
    expect(screen.getByText(/این جایگاه لینک متنی را نمایش نمی‌دهد/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(createAd).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'text-link', imageUrl: null, imageWidth: null, imageHeight: null }),
      expect.any(Object),
    )
  })

  it('ظرفیت پر و صف انتظار را مدیریت می‌کند', () => {
    mocks.availability.mockReturnValue({
      data: { placements: [{ code: 'news-top', booked: 1, maxItems: 1, full: true }] },
      isPending: false,
      isError: false,
    })
    renderNew()
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c1' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /بالای خانه/ }))
    expect(screen.getByText(/ظرفیت این کمپین: 1 از 1/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText(/صف انتظار را تأیید کنید/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /به صف انتظار/ }))
    expect(screen.getByText(/1 جایگاه در صف انتظار/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(createAd).toHaveBeenCalledWith(expect.objectContaining({ queue: true }), expect.any(Object))
  })

  it('فقط جایگاه‌های خالی را انتخاب می‌کند و وضعیت بررسی ظرفیت را نشان می‌دهد', () => {
    mocks.availability.mockReturnValue({
      data: { placements: [{ code: 'news-top', booked: 1, maxItems: 1, full: true }] },
      isPending: true,
      isError: true,
    })
    const pending = renderNew()
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c1' } })
    expect(screen.getByText(/در حال بررسی ظرفیت/)).toBeInTheDocument()
    expect(screen.getByText(/بررسی ظرفیت ممکن نشد/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'فقط جایگاه‌های خالی' })).toBeDisabled()
    pending.unmount()

    mocks.availability.mockReturnValue({
      data: { placements: [{ code: 'news-top', booked: 1, maxItems: 1, full: true }] },
      isPending: false,
      isError: false,
    })
    renderNew()
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c1' } })
    fireEvent.click(screen.getByRole('button', { name: 'فقط جایگاه‌های خالی' }))
    expect(screen.getByRole('checkbox', { name: /جایگاه تازه/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /بالای خانه/ })).not.toBeChecked()
    expect(screen.getByText(/نامشخص \(جایگاه تازه\)/)).toBeInTheDocument()
  })

  it('آپلود تصویر را اعتبارسنجی، ثبت و حذف می‌کند', async () => {
    renderNew()
    const input = document.getElementById('ad-image-file') as HTMLInputElement
    const file = new File(['x'], 'a.png', { type: 'image/png' })

    mocks.inspectImage.mockRejectedValueOnce(new AdImageError('ابعاد نامعتبر'))
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('ابعاد نامعتبر')).toBeInTheDocument())

    mocks.inspectImage.mockRejectedValueOnce(new Error('boom'))
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('تصویر انتخابی معتبر نیست')).toBeInTheDocument())

    fireEvent.change(input, { target: { files: [] } })
    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onSuccess({ url: '/api/i.png', width: 30, height: 40 }))
    expect(screen.getByText(/30×40/)).toBeInTheDocument()
    expect(screen.getByAltText('پیش‌نمایش تصویر آگهی')).toHaveAttribute('src', '/api/i.png')
    expect(screen.getByLabelText('عرض تصویر (px)', { exact: false })).toHaveValue(30)
    fireEvent.click(screen.getByRole('button', { name: 'حذف تصویر' }))
    expect(screen.queryByAltText('پیش‌نمایش تصویر آگهی')).not.toBeInTheDocument()

    fireEvent.change(input, { target: { files: [file] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalledTimes(2))
    act(() => uploadMutate.mock.calls[1][1].onError(new Error('آپلود نشد')))
    expect(screen.getByText('آپلود نشد')).toBeInTheDocument()
  })

  it('حین آپلود دکمه‌ها را غیرفعال می‌کند', () => {
    mocks.uploadImage.mockReturnValue(mutation(uploadMutate, { isPending: true }))
    render(
      <AdFormModal
        open
        ad={ad}
        advertisers={advertisers}
        campaigns={campaigns}
        placements={placements}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'در حال آپلود…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'حذف تصویر' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'ذخیره آگهی' })).toBeDisabled()
  })

  it('ویرایش را بدون کمپین و با نسخه می‌فرستد', () => {
    const onClose = vi.fn()
    mocks.updateAd.mockReturnValue(mutation(updateAdFn, { error: new Error('خطای ویرایش') }))
    render(
      <AdFormModal
        open
        ad={ad}
        advertisers={advertisers}
        campaigns={campaigns}
        placements={placements}
        onClose={onClose}
      />,
    )
    expect(screen.getByText('ویرایش آگهی')).toBeInTheDocument()
    expect(screen.getByText('خطای ویرایش')).toBeInTheDocument()
    expect(screen.getByLabelText('آگهی‌دهنده', { exact: false })).toBeDisabled()
    expect(screen.getByLabelText(/^کمپین/)).toBeDisabled()
    expect(screen.getByAltText('پیش‌نمایش تصویر آگهی')).toBeInTheDocument()
    fireEvent.submit(document.getElementById('ad-form')!)
    const patch = updateAdFn.mock.calls[0][0] as { id: string; payload: Record<string, unknown> }
    expect(patch.id).toBe('ad1')
    expect(patch.payload).not.toHaveProperty('campaignId')
    expect(patch.payload).toMatchObject({ version: 4, imageWidth: 100, imageHeight: 50, placementCodes: ['news-top'] })
    act(() => updateAdFn.mock.calls[0][1].onError({ fields: { title: 'سرور' } }))
    expect(screen.getByText('سرور')).toBeInTheDocument()
  })
})

describe('حالت‌های تعاملی باقی‌مانده آگهی', () => {
  const renderNew = () =>
    render(<AdFormModal open ad={null} advertisers={advertisers} campaigns={campaigns} placements={placements} onClose={vi.fn()} />)

  it('فرم بسته چیزی رندر نمی‌کند', () => {
    render(<AdFormModal open={false} ad={null} advertisers={[]} campaigns={[]} placements={[]} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('انتخاب جایگاه را برمی‌گرداند و ظرفیت غیرپر را نشان می‌دهد', () => {
    mocks.availability.mockReturnValue({
      data: { placements: [{ code: 'news-top', booked: 1, maxItems: 3, full: false }] },
      isPending: false,
      isError: false,
    })
    renderNew()
    fireEvent.change(screen.getByLabelText(/^کمپین/), { target: { value: 'c1' } })
    const box = screen.getByRole('checkbox', { name: /بالای خانه/ })
    fireEvent.click(box)
    expect(box).toBeChecked()
    fireEvent.click(box)
    expect(box).not.toBeChecked()
    expect(screen.getByText(/ظرفیت این کمپین: 1 از 3/)).toBeInTheDocument()
    expect(screen.queryByText(/نیازمند صف انتظار/)).not.toBeInTheDocument()
  })

  it('کلیک انتخاب فایل و بازگشت خطای بدون پیام را پوشش می‌دهد', async () => {
    const onClose = vi.fn()
    mocks.updateAd.mockReturnValue(mutation(updateAdFn))
    render(
      <AdFormModal open ad={ad} advertisers={advertisers} campaigns={campaigns} placements={placements} onClose={onClose} />,
    )
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    fireEvent.click(screen.getByRole('button', { name: 'جایگزینی فایل' }))
    expect(click).toHaveBeenCalled()
    const input = document.getElementById('ad-image-file') as HTMLInputElement
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onError(new Error('')))
    expect(screen.getByText('آپلود تصویر ناموفق بود')).toBeInTheDocument()
    fireEvent.submit(document.getElementById('ad-form')!)
    act(() => updateAdFn.mock.calls[0][1].onSuccess())
    expect(onClose).toHaveBeenCalled()
    act(() => updateAdFn.mock.calls[0][1].onError(new Error('بی‌فیلد')))
    expect(screen.queryByText('بی‌فیلد')).not.toBeInTheDocument()
  })

  it('در حال ذخیره را روی ساخت نشان می‌دهد', () => {
    mocks.createAd.mockReturnValue(mutation(createAd, { isPending: true }))
    renderNew()
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
  })

  it('نشانی‌های ناامن تصویر و مقصد را رد می‌کند', () => {
    render(<AdFormModal open ad={ad} advertisers={advertisers} campaigns={campaigns} placements={placements} onClose={vi.fn()} />)
    fireEvent.change(document.querySelector('#ad-image')!, { target: { value: 'javascript:alert(1)' } })
    fireEvent.change(screen.getByLabelText('نشانی مقصد', { exact: false }), { target: { value: 'javascript:alert(2)' } })
    fireEvent.submit(document.getElementById('ad-form')!)
    expect(screen.getByText(/نشانی تصویر باید با http/)).toBeInTheDocument()
    expect(screen.getByText(/نشانی مقصد باید با http/)).toBeInTheDocument()
  })
})

describe('باز بودن اولیهٔ تنظیمات بیشتر آگهی ویرایشی', () => {
  const bare = { ...(ad as object), sponsor: '', ctaLabel: '', imageUrl: '', priority: 0 }
  const detailsFor = (item: object) => {
    render(<AdFormModal open ad={item as never} advertisers={advertisers} campaigns={campaigns} placements={placements} onClose={vi.fn()} />)
    return document.querySelector('details.advanced-section') as HTMLDetailsElement
  }

  it('اگر هیچ فیلد پیشرفته‌ای مقدار ندارد، بسته می‌ماند', () => {
    expect(detailsFor(bare).open).toBe(false)
  })

  it.each([
    ['sponsor', 'اسپانسر'],
    ['ctaLabel', 'کلیک'],
    ['imageUrl', 'https://a.se/i.png'],
    ['priority', 2],
  ])('فقط با مقدار %s باز می‌شود', (key, value) => {
    expect(detailsFor({ ...bare, [key]: value }).open).toBe(true)
  })
})

describe('نبود دادهٔ ظرفیت', () => {
  it('فرم را با نبود جایگاه‌های ظرفیت باز می‌کند', () => {
    mocks.availability.mockReturnValue({ data: undefined, isPending: false })
    render(<AdFormModal open ad={null} advertisers={advertisers} campaigns={campaigns} placements={[]} onClose={vi.fn()} />)
    expect(document.getElementById('ad-form')).toBeInTheDocument()
  })
})
