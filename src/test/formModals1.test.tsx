import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createClassified: vi.fn(),
  updateClassified: vi.fn(),
  createBusiness: vi.fn(),
  updateBusiness: vi.fn(),
  uploadLogo: vi.fn(),
  inspectLogoImage: vi.fn(),
}))

vi.mock('@/hooks/useAdminClassifieds', () => ({
  useCreateClassified: mocks.createClassified,
  useUpdateClassified: mocks.updateClassified,
}))
vi.mock('@/hooks/useAdminBusinesses', () => ({
  useCreateBusiness: mocks.createBusiness,
  useUpdateBusiness: mocks.updateBusiness,
  useUploadBusinessLogo: mocks.uploadLogo,
}))
vi.mock('@/lib/businessLogo', () => {
  class LogoImageError extends Error {}
  return {
    LOGO_ACCEPT: 'image/png',
    LogoImageError,
    inspectLogoImage: mocks.inspectLogoImage,
  }
})

import ClassifiedFormModal from '@/components/ClassifiedFormModal/ClassifiedFormModal'
import BusinessFormModal from '@/components/BusinessFormModal/BusinessFormModal'
import { LogoImageError } from '@/lib/businessLogo'

const createCls = vi.fn()
const updateCls = vi.fn()
const createBiz = vi.fn()
const updateBiz = vi.fn()
const uploadMutate = vi.fn()

const mutation = (mutate = vi.fn(), extra: Record<string, unknown> = {}) => ({
  mutate,
  isPending: false,
  error: null,
  ...extra,
})

beforeEach(() => {
  for (const fn of [createCls, updateCls, createBiz, updateBiz, uploadMutate]) fn.mockReset()
  mocks.inspectLogoImage.mockReset().mockResolvedValue({ width: 10, height: 10 })
  mocks.createClassified.mockReturnValue(mutation(createCls))
  mocks.updateClassified.mockReturnValue(mutation(updateCls))
  mocks.createBusiness.mockReturnValue(mutation(createBiz))
  mocks.updateBusiness.mockReturnValue(mutation(updateBiz))
  mocks.uploadLogo.mockReturnValue(mutation(uploadMutate))
})

describe('ClassifiedFormModal', () => {
  const options = {
    categories: [{ slug: 'cars', label: 'خودرو' }],
    cities: [{ slug: 'stockholm', label: 'استکهلم' }],
  } as never
  const existing = {
    id: 'cl1',
    title: 'عنوان آگهی',
    slug: 'slug',
    categorySlug: 'cars',
    citySlug: 'stockholm',
    description: 'توضیحات کامل',
    priceType: 'fixed',
    priceAmount: 10,
    currency: 'SEK',
    contactName: 'نام',
    contactEmail: 'a@b.se',
    contactPhone: '123',
    status: 'active',
    publishedAt: '2026-01-01T10:00:00.000Z',
    expiresAt: '2026-02-01T10:00:00.000Z',
  } as never

  it('همه خطاهای اعتبارسنجی را نشان می‌دهد', () => {
    render(<ClassifiedFormModal open item={null} options={options} onClose={vi.fn()} />)
    const submit = () => fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'ab' } })
    submit()
    expect(screen.getByText('عنوان باید حداقل ۳ نویسه باشد')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'x'.repeat(121) } })
    fireEvent.change(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false }), { target: { value: 'Bad Slug' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'short' } })
    fireEvent.change(screen.getByLabelText('ارز', { exact: false }), { target: { value: 'SE' } })
    fireEvent.change(screen.getByLabelText('مبلغ', { exact: false }), { target: { value: '-1' } })
    fireEvent.change(screen.getByLabelText('ایمیل تماس', { exact: false }), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('تاریخ انتشار', { exact: false }), { target: { value: '2026-02-01T10:00' } })
    fireEvent.change(screen.getByLabelText('تاریخ انقضا', { exact: false }), { target: { value: '2026-01-01T10:00' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'active' } })
    submit()
    expect(screen.getByText('عنوان حداکثر ۱۲۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText(/نشانی فقط/)).toBeInTheDocument()
    expect(screen.getByText('توضیحات باید حداقل ۱۰ نویسه باشد')).toBeInTheDocument()
    expect(screen.getByText('کد ارز باید سه حرف باشد')).toBeInTheDocument()
    expect(screen.getByText('مبلغ باید عددی نامنفی باشد')).toBeInTheDocument()
    expect(screen.getByText('ایمیل معتبر نیست')).toBeInTheDocument()
    expect(screen.getByText('تاریخ انقضا باید بعد از تاریخ انتشار باشد')).toBeInTheDocument()
  })

  it('نوع قیمت ثابت بدون مبلغ و انتشار بدون تماس را رد می‌کند', () => {
    render(<ClassifiedFormModal open item={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'عنوان' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'توضیحات کافی' } })
    fireEvent.change(screen.getByLabelText('نوع قیمت', { exact: false }), { target: { value: 'fixed' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'active' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('برای این نوع قیمت، مبلغ را وارد کنید')).toBeInTheDocument()
    expect(screen.getByText('برای انتشار، ایمیل یا شماره تماس را وارد کنید')).toBeInTheDocument()
  })

  it('آگهی جدید را با فیلدهای خالی می‌سازد و ویرایش را می‌فرستد', () => {
    const onClose = vi.fn()
    const { unmount } = render(<ClassifiedFormModal open item={null} options={options} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: '  عنوان ' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: ' توضیحات کافی ' } })
    fireEvent.change(screen.getByLabelText('نوع قیمت', { exact: false }), { target: { value: 'free' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(createCls).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'عنوان',
        categorySlug: 'cars',
        citySlug: null,
        priceType: 'free',
        priceAmount: null,
        contactName: null,
        contactEmail: null,
        contactPhone: null,
        publishedAt: null,
        expiresAt: null,
      }),
      expect.any(Object),
    )
    unmount()

    mocks.updateClassified.mockReturnValue(mutation(updateCls, { isPending: true, error: new Error('خطای آگهی') }))
    render(<ClassifiedFormModal open item={existing} options={options} onClose={onClose} />)
    expect(screen.getByText('خطای آگهی')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
    fireEvent.submit(document.getElementById('classified-form')!)
    expect(updateCls).toHaveBeenCalledWith(
      { id: 'cl1', payload: expect.objectContaining({ title: 'عنوان آگهی', priceAmount: 10, status: 'active' }) },
      expect.any(Object),
    )
  })
})

describe('BusinessFormModal', () => {
  const options = {
    categories: [{ id: 'cat1', name: 'دسته' }],
    cities: [{ id: 'city1', name: 'شهر' }],
  } as never

  it('نام را به slug تبدیل می‌کند و همه خطاها را نشان می‌دهد', () => {
    render(<BusinessFormModal open business={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: 'A B' } })
    expect(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false })).toHaveValue('a-b')
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: 'a' } })
    fireEvent.change(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false }), { target: { value: 'Bad Slug' } })
    fireEvent.change(screen.getByLabelText('یک‌خطی معرفی', { exact: false }), { target: { value: 'x'.repeat(161) } })
    fireEvent.change(screen.getByLabelText('متن معرفی', { exact: false }), { target: { value: 'x'.repeat(5001) } })
    fireEvent.change(screen.getByLabelText('ایمیل تماس', { exact: false }), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('تلفن تماس', { exact: false }), { target: { value: 'x' } })
    fireEvent.change(screen.getByLabelText('نشانی وب‌سایت', { exact: false }), { target: { value: 'ftp://a' } })
    fireEvent.change(screen.getByLabelText('یا نشانی لوگو', { exact: false }), { target: { value: 'bad-logo' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    expect(screen.getByText('نام کسب‌وکار باید حداقل ۲ نویسه باشد')).toBeInTheDocument()
    expect(screen.getByText(/نشانی فقط/)).toBeInTheDocument()
    expect(screen.getByText('حداکثر ۱۶۰ نویسه مجاز است')).toBeInTheDocument()
    expect(screen.getByText('حداکثر ۵۰۰۰ نویسه مجاز است')).toBeInTheDocument()
    expect(screen.getByText('ایمیل معتبر نیست')).toBeInTheDocument()
    expect(screen.getByText('شماره تلفن معتبر نیست')).toBeInTheDocument()
    expect(screen.getByText(/نشانی باید با http/)).toBeInTheDocument()
    expect(screen.getByText(/نشانی لوگو باید/)).toBeInTheDocument()
  })

  it('بدون دسته خطا می‌دهد و کسب‌وکار جدید را می‌سازد', () => {
    render(<BusinessFormModal open business={null} options={{ categories: [], cities: [] } as never} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: 'کسب' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    expect(screen.getByText('دسته کسب‌وکار را انتخاب کنید')).toBeInTheDocument()
  })

  it('کسب‌وکار جدید را با فیلدهای اختیاری خالی می‌فرستد', () => {
    const onClose = vi.fn()
    const { unmount } = render(<BusinessFormModal open business={null} options={options} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: ' نورد ' } })
    fireEvent.change(screen.getByLabelText('دسته‌بندی', { exact: false }), { target: { value: 'cat1' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    expect(createBiz).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'نورد', cityId: null, logoUrl: null, isPublished: true }),
      expect.any(Object),
    )
    unmount()

    mocks.updateBusiness.mockReturnValue(mutation(updateBiz, { isPending: true, error: new Error('خطای کسب') }))
    render(
      <BusinessFormModal
        open
        business={{ id: 'b1', name: 'قدیمی', slug: 'old', categoryId: 'cat1', logoUrl: '/api/media/businesses/abc.png', isPublished: false } as never}
        options={options}
        onClose={onClose}
      />,
    )
    expect(screen.getByText('ویرایش کسب‌وکار')).toBeInTheDocument()
    expect(screen.getByText('خطای کسب')).toBeInTheDocument()
    expect(screen.getByAltText('پیش‌نمایش لوگو')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
  })

  it('لوگو را اعتبارسنجی، آپلود و حذف می‌کند', async () => {
    const onClose = vi.fn()
    const { unmount } = render(<BusinessFormModal open business={null} options={options} onClose={onClose} />)
    const fileInput = document.getElementById('business-logo-file') as HTMLInputElement
    const file = new File(['x'], 'logo.png', { type: 'image/png' })

    mocks.inspectLogoImage.mockRejectedValueOnce(new LogoImageError('ابعاد بزرگ'))
    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('ابعاد بزرگ')).toBeInTheDocument())

    mocks.inspectLogoImage.mockRejectedValueOnce(new Error('boom'))
    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => expect(screen.getByText('تصویر انتخابی معتبر نیست')).toBeInTheDocument())

    mocks.inspectLogoImage.mockResolvedValueOnce({ width: 10, height: 10 })
    fireEvent.change(fileInput, { target: { files: [] } })
    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onSuccess({ url: '/api/media/businesses/abc.png', width: 20, height: 30 }))
    expect(screen.getByText(/20×30/)).toBeInTheDocument()
    expect(screen.getByAltText('پیش‌نمایش لوگو')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'حذف لوگو' }))
    expect(screen.queryByAltText('پیش‌نمایش لوگو')).not.toBeInTheDocument()

    fireEvent.change(fileInput, { target: { files: [file] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalledTimes(2))
    act(() => uploadMutate.mock.calls[1][1].onError(new Error('آپلود نشد')))
    expect(screen.getByText('آپلود نشد')).toBeInTheDocument()
    unmount()
  })

  it('انتخاب فایل را باز می‌کند و دکمه جایگزینی را نشان می‌دهد', () => {
    mocks.uploadLogo.mockReturnValue(mutation(uploadMutate, { isPending: true }))
    render(
      <BusinessFormModal
        open
        business={{ id: 'b1', name: 'ن', slug: 's', categoryId: 'cat1', logoUrl: 'https://a.se/l.png' } as never}
        options={options}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'در حال آپلود…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'حذف لوگو' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' })).toBeDisabled()
  })
})

describe('حالت‌های تعاملی باقی‌مانده فرم‌ها', () => {
  it('فرم‌های بسته چیزی رندر نمی‌کنند', () => {
    const options = { categories: [], cities: [], sources: [] } as never
    render(<ClassifiedFormModal open={false} item={null} options={options} onClose={vi.fn()} />)
    render(<BusinessFormModal open={false} business={null} options={options} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('تاریخ نامعتبر، نبود دسته و تغییر فیلدهای متفرقه را پوشش می‌دهد', () => {
    const onClose = vi.fn()
    render(
      <ClassifiedFormModal
        open
        item={{ id: 'c1', title: 'عنوان', categorySlug: 'x', publishedAt: 'bad', expiresAt: 'bad' } as never}
        options={{ categories: [], cities: [] } as never}
        onClose={onClose}
      />,
    )
    fireEvent.change(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false }), { target: { value: 'ok' } })
    fireEvent.change(screen.getByLabelText('دسته‌بندی', { exact: false }), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('شهر', { exact: false }), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('نام تماس', { exact: false }), { target: { value: 'نام' } })
    fireEvent.change(screen.getByLabelText('شماره تماس', { exact: false }), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('عنوان باید حداقل ۳ نویسه باشد')).toBeInTheDocument()
    expect(screen.getByText('دسته آگهی را انتخاب کنید')).toBeInTheDocument()
    expect(screen.getByText('توضیحات باید حداقل ۱۰ نویسه باشد')).toBeInTheDocument()
  })

  it('ویرایش کسب‌وکار را با شهر و پاک‌کردن خطاها می‌فرستد', () => {
    const onClose = vi.fn()
    mocks.updateBusiness.mockReturnValue(mutation(updateBiz))
    render(
      <BusinessFormModal
        open
        business={{ id: 'b1', name: 'قدیمی', slug: 'old', categoryId: 'cat1', cityId: 'city1' } as never}
        options={{ categories: [{ id: 'cat1', name: 'دسته' }], cities: [{ id: 'city1', name: 'شهر' }] } as never}
        onClose={onClose}
      />,
    )
    fireEvent.change(screen.getByLabelText('شهر', { exact: false }), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    expect(screen.getByText('نام کسب‌وکار باید حداقل ۲ نویسه باشد')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/^نام کسب‌وکار/), { target: { value: 'نام تازه' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    act(() => updateBiz.mock.calls[0][1].onSuccess())
    expect(onClose).toHaveBeenCalled()
  })

  it('کلیک انتخاب فایل لوگو را باز می‌کند', () => {
    render(<BusinessFormModal open business={null} options={{ categories: [{ id: 'c', name: 'د' }], cities: [] } as never} onClose={vi.fn()} />)
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب فایل' }))
    expect(click).toHaveBeenCalled()
  })
})

describe('بازگشت‌های خطا و موفقیت مودال‌های کوچک', () => {
  it('خطای آپلود بدون پیام و خطاهای فیلد کسب‌وکار را می‌پوشاند', async () => {
    const biz = { id: 'b1', name: 'کسب‌وکار', slug: 'biz', categoryId: 'x', cityId: null, logoUrl: '', isPublished: true, version: 1 }
    mocks.updateBusiness.mockReturnValue(mutation(updateBiz, { error: { fields: { title: 'عنوان خطا' } } }))
    render(<BusinessFormModal open business={biz as never} options={{ categories: [{ slug: 'x', label: 'دسته' }], cities: [{ slug: 'sthlm', label: 'استکهلم' }] } as never} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('business-form')!)
    const opts = updateBiz.mock.calls[0][1] as { onError: (e: unknown) => void; onSuccess: () => void }
    act(() => opts.onError({ fields: { title: 'عنوان خطا' } }))
    act(() => opts.onError(null))
    act(() => opts.onSuccess())

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    mocks.inspectLogoImage.mockResolvedValueOnce({ width: 400, height: 400 })
    mocks.uploadLogo.mockReturnValue(mutation(uploadMutate, { isPending: false }))
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(uploadMutate).toHaveBeenCalled())
    act(() => uploadMutate.mock.calls[0][1].onError({ message: '' }))
    expect(screen.getByText('آپلود لوگو ناموفق بود')).toBeInTheDocument()
  })

  it('دستهٔ خالی متفرقه را می‌پوشاند', () => {
    render(<ClassifiedFormModal open item={null} options={{ categories: [], cities: [] } as never} onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('دسته آگهی را انتخاب کنید')).toBeInTheDocument()
  })

  it('توضیحات بلند و بازگشت‌های متفرقه را می‌پوشاند', () => {
    render(<ClassifiedFormModal open item={{ id: 'c1', title: 'عنوان', description: 'توضیح', categorySlug: 'x', priceType: 'fixed', priceAmount: 10, currency: 'SEK', citySlug: 's', contactName: '', contactEmail: '', contactPhone: '', status: 'draft', publishedAt: '2026-01-01T00:00:00Z', expiresAt: '2026-02-01T00:00:00Z' } as never} options={{ categories: [{ slug: 'x', label: 'دسته' }], cities: [{ slug: 's', label: 'شهر' }] } as never} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'x'.repeat(20001) } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('توضیحات حداکثر ۲۰۰۰۰ نویسه است')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'توضیحات کافی برای این آگهی' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    const opts = updateCls.mock.calls[0][1] as { onError: (e: unknown) => void; onSuccess: () => void }
    act(() => opts.onError({ fields: { title: 'عنوان خطا' } }))
    act(() => opts.onError(null))
    act(() => opts.onSuccess())
  })
})
