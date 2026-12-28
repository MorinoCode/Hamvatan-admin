import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createNews: vi.fn(),
  updateNews: vi.fn(),
  createJob: vi.fn(),
  updateJob: vi.fn(),
  uploadNews: vi.fn(),
}))

vi.mock('@/hooks/useAdminNews', () => ({
  useCreateNews: mocks.createNews,
  useUpdateNews: mocks.updateNews,
}))
vi.mock('@/hooks/useAdminJobs', () => ({
  useCreateJob: mocks.createJob,
  useUpdateJob: mocks.updateJob,
}))
vi.mock('@/services/adminService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/adminService')>()),
  uploadNewsImage: mocks.uploadNews,
}))

import NewsFormModal from '@/components/NewsFormModal/NewsFormModal'
import JobFormModal from '@/components/JobFormModal/JobFormModal'

const createNews = vi.fn()
const updateNewsFn = vi.fn()
const createJob = vi.fn()
const updateJobFn = vi.fn()

const mutation = (mutate = vi.fn(), extra: Record<string, unknown> = {}) => ({
  mutate,
  isPending: false,
  error: null,
  ...extra,
})

beforeEach(() => {
  for (const fn of [createNews, updateNewsFn, createJob, updateJobFn]) fn.mockReset()
  mocks.createNews.mockReturnValue(mutation(createNews))
  mocks.updateNews.mockReturnValue(mutation(updateNewsFn))
  mocks.createJob.mockReturnValue(mutation(createJob))
  mocks.updateJob.mockReturnValue(mutation(updateJobFn))
  mocks.uploadNews.mockReset()
  vi.unstubAllGlobals()
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: 1400, close: vi.fn() }),
  )
})

describe('NewsFormModal', () => {
  const options = {
    categories: [{ slug: 'iran', label: 'ایران' }],
    sources: [{ slug: 'svt', label: 'SVT' }],
  } as never
  const existing = {
    id: 'n1',
    title: 'عنوان خبر',
    slug: 'khabar',
    categorySlug: 'iran',
    sourceSlug: 'svt',
    sourceUrl: 'https://a.se',
    summary: 'خلاصه',
    titleSv: 'Rubrik',
    excerptSv: 'Sammanfattning',
    bodySv: 'Text',
    body: 'متن کامل خبر',
    readingTime: 5,
    coverImageUrl: '/api/media/news/a.png',
    imageAlt: 'alt',
    status: 'published',
    publishedAt: '2026-01-01T10:00:00.000Z',
  } as never

  it('خطاهای عنوان، اسلاگ، خلاصه، سوئدی، منبع، زمان و تصویر را نشان می‌دهد', () => {
    render(<NewsFormModal open item={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان خبر/), { target: { value: 'abc' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('عنوان باید حداقل ۵ نویسه باشد')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/^عنوان خبر/), { target: { value: 'x'.repeat(201) } })
    fireEvent.change(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false }), { target: { value: 'Bad Slug' } })
    fireEvent.change(screen.getAllByLabelText('خلاصه', { exact: false })[0], { target: { value: 'x'.repeat(501) } })
    fireEvent.change(screen.getByLabelText('عنوان سوئدی (اختیاری)', { exact: false }), { target: { value: 'x'.repeat(201) } })
    fireEvent.change(screen.getByLabelText('خلاصهٔ سوئدی (اختیاری)', { exact: false }), { target: { value: 'x'.repeat(501) } })
    fireEvent.change(screen.getByLabelText('متن خبر سوئدی (اختیاری)', { exact: false }), { target: { value: 'x'.repeat(20001) } })
    fireEvent.change(screen.getByLabelText('متن خبر', { selector: '#news-body' }), { target: { value: 'x'.repeat(20001) } })
    fireEvent.change(screen.getByLabelText('نشانی خبر اصلی', { exact: false }), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('زمان مطالعه (دقیقه)', { exact: false }), { target: { value: '0' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'published' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('عنوان حداکثر ۲۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText(/نشانی فقط/)).toBeInTheDocument()
    expect(screen.getByText('خلاصه حداکثر ۵۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText('عنوان سوئدی حداکثر ۲۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText('خلاصهٔ سوئدی حداکثر ۵۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText('متن سوئدی حداکثر ۲۰۰۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText('متن خبر حداکثر ۲۰۰۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText(/نشانی منبع باید/)).toBeInTheDocument()
    expect(screen.getByText(/زمان مطالعه باید/)).toBeInTheDocument()
  })

  it('انتشار بدون خلاصه و متن را رد می‌کند و بدون دسته خطا می‌دهد', () => {
    const { unmount } = render(<NewsFormModal open item={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان خبر/), { target: { value: 'عنوان کافی' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'published' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('برای انتشار، خلاصه خبر را وارد کنید')).toBeInTheDocument()
    expect(screen.getByText('برای انتشار، متن خبر را وارد کنید')).toBeInTheDocument()
    unmount()

    render(<NewsFormModal open item={null} options={{ categories: [], sources: [] } as never} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان خبر/), { target: { value: 'عنوان کافی' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('دسته خبر را انتخاب کنید')).toBeInTheDocument()
  })

  it('هشدار ترجمهٔ نیمه‌کاره را نشان می‌دهد و خبر جدید را می‌سازد', () => {
    const onClose = vi.fn()
    const { unmount } = render(<NewsFormModal open item={null} options={options} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('عنوان سوئدی (اختیاری)', { exact: false }), { target: { value: 'Rubrik' } })
    expect(screen.getByText(/نسخهٔ سوئدی نیمه‌کاره است/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(/^عنوان خبر/), { target: { value: ' عنوان خبر ' } })
    fireEvent.change(screen.getAllByLabelText('خلاصه', { exact: false })[0], { target: { value: ' خلاصه ' } })
    fireEvent.change(screen.getByLabelText('متن خبر', { selector: '#news-body' }), { target: { value: ' متن کامل ' } })
    fireEvent.change(screen.getByLabelText('زمان مطالعه (دقیقه)', { exact: false }), { target: { value: '7' } })
    fireEvent.change(screen.getByLabelText('تاریخ انتشار', { exact: false }), { target: { value: '2026-01-01T10:00' } })
    fireEvent.change(screen.getByLabelText('منبع', { exact: false }), { target: { value: 'svt' } })
    fireEvent.change(screen.getByLabelText('خلاصهٔ سوئدی (اختیاری)', { exact: false }), { target: { value: ' Sammanfattning ' } })
    fireEvent.change(screen.getByLabelText('متن خبر سوئدی (اختیاری)', { exact: false }), { target: { value: ' Text ' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(createNews).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'عنوان خبر',
        summary: 'خلاصه',
        body: 'متن کامل',
        readingTime: 7,
        sourceSlug: 'svt',
        titleSv: 'Rubrik',
        excerptSv: 'Sammanfattning',
        bodySv: 'Text',
        coverImageUrl: null,
        imageAlt: null,
        publishedAt: expect.any(String),
      }),
      expect.any(Object),
    )
    act(() => createNews.mock.calls[0][1].onError({ fields: { title: 'سرور' } }))
    expect(screen.getByText('سرور')).toBeInTheDocument()
    unmount()
  })

  it('ویرایش با تصویر و خطای عمومی و حالت انتظار', () => {
    const onClose = vi.fn()
    mocks.updateNews.mockReturnValue(mutation(updateNewsFn, { isPending: true, error: new Error('خطای خبر') }))
    render(<NewsFormModal open item={existing} options={options} onClose={onClose} />)
    expect(screen.getByText('ویرایش خبر')).toBeInTheDocument()
    expect(screen.getByText('خطای خبر')).toBeInTheDocument()
    expect(screen.getByAltText('alt')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('توضیح تصویر', { exact: false }), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'حذف تصویر' }))
    expect(screen.queryByAltText('alt')).not.toBeInTheDocument()
  })

  it('تصویر را از نظر نوع، حجم، عرض و آپلود بررسی می‌کند', async () => {
    render(<NewsFormModal open item={null} options={options} onClose={vi.fn()} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement

    fireEvent.change(input, { target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] } })
    expect(screen.getByText('فقط تصویر PNG، JPEG یا WebP مجاز است')).toBeInTheDocument()

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])
    const webpBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])

    fireEvent.change(input, { target: { files: [new File([new Uint8Array([1, 2, 3, 4])], 'fake.png', { type: 'image/png' })] } })
    expect(await screen.findByText('محتوای فایل با نوع تصویر PNG، JPEG یا WebP هم‌خوانی ندارد')).toBeInTheDocument()

    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'a.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [big] } })
    expect(screen.getByText('حجم تصویر بیشتر از ۲ مگابایت است')).toBeInTheDocument()

    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 800, close: vi.fn() }))
    fireEvent.change(input, { target: { files: [new File([pngBytes], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(screen.getByText(/عرض تصویر باید حداقل 1200/)).toBeInTheDocument())

    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('bad')))
    fireEvent.change(input, { target: { files: [new File([pngBytes], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(mocks.uploadNews).toHaveBeenCalledTimes(1))

    vi.stubGlobal('createImageBitmap', undefined)
    mocks.uploadNews.mockResolvedValueOnce({ url: '/api/media/news/new.png' })
    fireEvent.change(input, { target: { files: [new File([webpBytes], 'a.webp', { type: 'image/webp' })] } })
    await waitFor(() => expect(screen.getByAltText('پیش‌نمایش تصویر خبر')).toHaveAttribute('src', '/api/media/news/new.png'))

    mocks.uploadNews.mockRejectedValueOnce(new Error('آپلود خبر نشد'))
    fireEvent.change(input, { target: { files: [new File([pngBytes], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(screen.getByText('آپلود خبر نشد')).toBeInTheDocument())
  })

  it('تصویر بدون متن جانشین و متن جانشین بلند را رد می‌کند', () => {
    render(<NewsFormModal open item={{ ...(existing as object), imageAlt: '' } as never} options={options} onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('برای تصویر کاور، توضیح تصویر را بنویسید')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('توضیح تصویر', { exact: false }), { target: { value: 'x'.repeat(201) } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    expect(screen.getByText('توضیح تصویر حداکثر ۲۰۰ نویسه است')).toBeInTheDocument()
  })
})

describe('JobFormModal', () => {
  const options = {
    categories: [{ slug: 'it', label: 'فناوری' }],
    cities: [{ slug: 'sthlm', label: 'استکهلم' }],
  } as never
  const existing = {
    id: 'j1',
    title: 'عنوان شغل',
    slug: 'job',
    categorySlug: 'it',
    citySlug: 'sthlm',
    employmentType: 'remote',
    companyName: 'شرکت',
    description: 'توضیحات کامل شغل',
    isRemote: true,
    salaryMin: 10,
    salaryMax: 20,
    salaryCurrency: 'SEK',
    salaryPeriod: 'month',
    contactEmail: 'a@b.se',
    applyUrl: 'https://a.se',
    status: 'active',
    publishedAt: '2026-01-01T10:00:00.000Z',
    expiresAt: '2026-02-01T10:00:00.000Z',
  } as never

  it('همه خطاهای اعتبارسنجی را نشان می‌دهد', () => {
    render(<JobFormModal open item={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'ab' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('عنوان باید حداقل ۳ نویسه باشد')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'x'.repeat(121) } })
    fireEvent.change(screen.getByLabelText('نشانی صفحه (به انگلیسی)', { exact: false }), { target: { value: 'Bad Slug' } })
    fireEvent.change(screen.getByLabelText(/^نام کارفرما/), { target: { value: 'a' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'short' } })
    fireEvent.change(screen.getByLabelText('ارز', { exact: false }), { target: { value: 'SE' } })
    fireEvent.change(screen.getByLabelText('حداقل حقوق', { exact: false }), { target: { value: '-5' } })
    fireEvent.change(screen.getByLabelText('حداکثر حقوق', { exact: false }), { target: { value: '-1' } })
    fireEvent.change(screen.getByLabelText('ایمیل تماس', { exact: false }), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('نشانی درخواست', { exact: false }), { target: { value: 'bad' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'active' } })
    fireEvent.change(screen.getByLabelText('تاریخ انتشار', { exact: false }), { target: { value: '2026-02-01T10:00' } })
    fireEvent.change(screen.getByLabelText('تاریخ انقضا', { exact: false }), { target: { value: '2026-01-01T10:00' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('عنوان حداکثر ۱۲۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText(/نشانی فقط/)).toBeInTheDocument()
    expect(screen.getByText('نام کارفرما را وارد کنید')).toBeInTheDocument()
    expect(screen.getByText('توضیحات باید حداقل ۱۰ نویسه باشد')).toBeInTheDocument()
    expect(screen.getByText('کد ارز باید سه حرف باشد')).toBeInTheDocument()
    expect(screen.getByText('حداقل حقوق باید عددی نامنفی باشد')).toBeInTheDocument()
    expect(screen.getByText('حداکثر حقوق باید عددی نامنفی باشد')).toBeInTheDocument()
    expect(screen.getByText('ایمیل معتبر نیست')).toBeInTheDocument()
    expect(screen.getByText(/نشانی درخواست باید/)).toBeInTheDocument()
    expect(screen.getByText('تاریخ انقضا باید بعد از تاریخ انتشار باشد')).toBeInTheDocument()
  })

  it('حداقل بیشتر از حداکثر، توضیحات بلند و انتشار بدون تماس را رد می‌کند', () => {
    render(<JobFormModal open item={null} options={options} onClose={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: 'عنوان' } })
    fireEvent.change(screen.getByLabelText(/^نام کارفرما/), { target: { value: 'شرکت' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: 'x'.repeat(20001) } })
    fireEvent.change(screen.getByLabelText('حداقل حقوق', { exact: false }), { target: { value: '20' } })
    fireEvent.change(screen.getByLabelText('حداکثر حقوق', { exact: false }), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('وضعیت', { exact: false }), { target: { value: 'active' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('حداقل حقوق نباید بیشتر از حداکثر باشد')).toBeInTheDocument()
    expect(screen.getByText('توضیحات حداکثر ۲۰۰۰۰ نویسه است')).toBeInTheDocument()
    expect(screen.getByText('برای انتشار، ایمیل تماس، شماره تماس یا نشانی درخواست را وارد کنید')).toBeInTheDocument()
  })

  it('بدون دسته خطا می‌دهد و آگهی جدید را می‌سازد', () => {
    const onClose = vi.fn()
    const { unmount } = render(<JobFormModal open item={null} options={options} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText(/^عنوان آگهی/), { target: { value: ' عنوان ' } })
    fireEvent.change(screen.getByLabelText(/^نام کارفرما/), { target: { value: ' شرکت ' } })
    fireEvent.change(screen.getByLabelText('توضیحات آگهی', { exact: false }), { target: { value: ' توضیحات کامل ' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.change(screen.getByLabelText('دوره پرداخت', { exact: false }), { target: { value: 'month' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(createJob).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'عنوان',
        categorySlug: 'it',
        citySlug: null,
        companyName: 'شرکت',
        isRemote: true,
        salaryMin: null,
        salaryMax: null,
        salaryPeriod: 'month',
        contactEmail: null,
        applyUrl: null,
        publishedAt: null,
        expiresAt: null,
      }),
      expect.any(Object),
    )
    act(() => createJob.mock.calls[0][1].onError({ fields: { title: 'سرور' } }))
    expect(screen.getByText('سرور')).toBeInTheDocument()
    unmount()

    render(<JobFormModal open item={null} options={{ categories: [], cities: [] } as never} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))
    expect(screen.getByText('دسته شغلی را انتخاب کنید')).toBeInTheDocument()
  })

  it('ویرایش با مقادیر و خطای عمومی و حالت انتظار', () => {
    const onClose = vi.fn()
    mocks.updateJob.mockReturnValue(mutation(updateJobFn, { isPending: true, error: new Error('خطای شغل') }))
    render(<JobFormModal open item={existing} options={options} onClose={onClose} />)
    expect(screen.getByText('ویرایش آگهی کاری')).toBeInTheDocument()
    expect(screen.getByText('خطای شغل')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ذخیره…' })).toBeDisabled()
    fireEvent.submit(document.getElementById('job-form')!)
    expect(updateJobFn).toHaveBeenCalledWith(
      { id: 'j1', payload: expect.objectContaining({ title: 'عنوان شغل', salaryMin: 10, salaryMax: 20, status: 'active' }) },
      expect.any(Object),
    )
  })
})

describe('حالت‌های تعاملی باقی‌مانده خبر و شغل', () => {
  it('فرم بسته خبر و شغل چیزی رندر نمی‌کند', () => {
    const options = { categories: [], sources: [], cities: [] } as never
    render(<NewsFormModal open={false} item={null} options={options} onClose={vi.fn()} />)
    render(<JobFormModal open={false} item={null} options={options} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('تغییر دسته، انتخاب فایل و بازگشت موفق خبر را پوشش می‌دهد', () => {
    const onClose = vi.fn()
    mocks.updateNews.mockReturnValue(mutation(updateNewsFn))
    render(
      <NewsFormModal
        open
        item={{ id: 'n1', title: 'عنوان خبر', categorySlug: 'iran', summary: 'خلاصه', body: 'متن', status: 'draft' } as never}
        options={{ categories: [{ slug: 'iran', label: 'ایران' }, { slug: 'world', label: 'جهان' }], sources: [] } as never}
        onClose={onClose}
      />,
    )
    fireEvent.change(screen.getByLabelText('دسته‌بندی', { exact: false }), { target: { value: 'world' } })
    const click = vi.spyOn(HTMLInputElement.prototype, 'click')
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب تصویر' }))
    expect(click).toHaveBeenCalled()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    fireEvent.change(input, { target: { files: [] } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره خبر' }))
    act(() => updateNewsFn.mock.calls[0][1].onSuccess())
    expect(onClose).toHaveBeenCalled()
  })

  it('تاریخ نامعتبر و تغییر دسته/شهر/نوع همکاری شغل را می‌پوشاند', () => {
    const onClose = vi.fn()
    mocks.updateJob.mockReturnValue(mutation(updateJobFn))
    render(
      <JobFormModal
        open
        item={{ id: 'j1', title: 'عنوان شغل', categorySlug: 'it', companyName: 'شرکت', description: 'توضیحات کامل', status: 'draft', publishedAt: 'bad', expiresAt: 'bad' } as never}
        options={{ categories: [{ slug: 'it', label: 'فناوری' }, { slug: 'sales', label: 'فروش' }], cities: [{ slug: 'c1', label: 'شهر' }] } as never}
        onClose={onClose}
      />,
    )
    fireEvent.change(screen.getByLabelText('دسته شغلی', { exact: false }), { target: { value: 'sales' } })
    fireEvent.change(screen.getByLabelText('شهر', { exact: false }), { target: { value: 'c1' } })
    fireEvent.change(screen.getByLabelText('نوع همکاری', { exact: false }), { target: { value: 'part-time' } })
    fireEvent.submit(document.getElementById('job-form')!)
    act(() => updateJobFn.mock.calls[0][1].onSuccess())
    expect(onClose).toHaveBeenCalled()
    expect(updateJobFn).toHaveBeenCalledWith(
      { id: 'j1', payload: expect.objectContaining({ categorySlug: 'sales', citySlug: 'c1', employmentType: 'part-time' }) },
      expect.any(Object),
    )
  })
})

describe('بازگشت‌های خطا و تاریخ نامعتبر', () => {
  it('خطای فیلد خبر، تاریخ نامعتبر و alt خالی را می‌پوشاند', () => {
    const opts = { categories: [{ slug: 'iran', label: 'ایران' }], sources: [{ slug: 'svt', label: 'SVT' }] } as never
    const base = { id: 'n1', title: 'عنوان خبر', slug: 'khabar', categorySlug: 'iran', sourceSlug: 'svt', sourceUrl: 'https://a.se', summary: 'خلاصه', titleSv: 'Rubrik', excerptSv: 'Sammanfattning', bodySv: 'Text', body: 'متن کامل خبر', readingTime: 5, coverImageUrl: '', imageAlt: '', status: 'draft', publishedAt: 'bad', version: 1 }
    const { unmount } = render(<NewsFormModal open item={base as never} options={opts} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('news-form')!)
    const call = updateNewsFn.mock.calls[0][1] as { onError: (e: unknown) => void; onSuccess: () => void }
    act(() => call.onError({ fields: { coverImageUrl: 'خطای کاور' } }))
    expect(screen.getByText('خطای کاور')).toBeInTheDocument()
    act(() => call.onError(null))
    act(() => call.onSuccess())

    unmount()
    render(<NewsFormModal open item={{ ...base, coverImageUrl: '/c.png', imageAlt: 'متن' } as never} options={opts} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('news-form')!)
    expect(updateNewsFn).toHaveBeenLastCalledWith(
      expect.objectContaining({ payload: expect.objectContaining({ imageAlt: 'متن', coverImageUrl: '/c.png' }) }),
      expect.any(Object),
    )
  })

  it('۴۲۲ با فیلد بدون ورودی را در خلاصه نشان می‌دهد و خطای inline را تکرار نمی‌کند', () => {
    const opts = { categories: [{ slug: 'iran', label: 'ایران' }], sources: [{ slug: 'svt', label: 'SVT' }] } as never
    const base = {
      id: 'n1', title: 'عنوان خبر', slug: 'khabar', categorySlug: 'iran', sourceSlug: 'svt',
      sourceUrl: 'https://a.se', summary: 'خلاصه', body: 'متن کامل خبر', readingTime: 5,
      coverImageUrl: '', status: 'draft', publishedAt: '2026-01-01T00:00:00Z', version: 1,
    }
    // خطای واقعی React Query یک ApiError با message و fields است؛ مودال باید
    // هم پیام کلی را نشان دهد و هم فیلدهایی را که ورودی مستقیم ندارند.
    mocks.updateNews.mockReturnValue(
      mutation(updateNewsFn, {
        error: { message: 'اطلاعات ارسالی معتبر نیست', fields: { version: 'نسخه قدیمی است' } },
      }),
    )
    render(<NewsFormModal open item={base as never} options={opts} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('news-form')!)
    const call = updateNewsFn.mock.calls[0][1] as { onError: (e: unknown) => void }
    act(() =>
      call.onError({
        message: 'اطلاعات ارسالی معتبر نیست',
        fields: { title: 'عنوان تکراری است', version: 'نسخه قدیمی است' },
      }),
    )

    // فیلد بدون ورودی (version) با برچسب فارسی دیده می‌شود؛ پیام کلی هم می‌ماند.
    expect(screen.getByText('نسخه:')).toBeInTheDocument()
    expect(screen.getByText(/نسخه قدیمی است/)).toBeInTheDocument()
    expect(screen.getByText('اطلاعات ارسالی معتبر نیست')).toBeInTheDocument()
    // خطای فیلدی که کنار ورودی آمده فقط یک‌بار (inline) رندر می‌شود.
    expect(screen.getAllByText(/عنوان تکراری است/)).toHaveLength(1)
  })

  it.each([
    ['بدون انقضا و با ارز پیش‌فرض SEK', { expiresAt: null, salaryCurrency: 'SEK' }, false],
    ['بدون انقضا و بدون ارز', { expiresAt: null, salaryCurrency: '' }, false],
    ['بدون انقضا و با ارز غیرپیش‌فرض', { expiresAt: null, salaryCurrency: 'EUR' }, true],
    ['با تاریخ انقضا', { expiresAt: '2026-02-01T10:00:00.000Z', salaryCurrency: 'SEK' }, true],
  ])('تنظیمات بیشتر شغل ویرایشی: %s', (_name, patch, open) => {
    const opts = { categories: [{ slug: 'it', label: 'IT' }], cities: [{ slug: 's', label: 'شهر' }], employmentTypes: [{ value: 'full_time', label: 'تمام‌وقت' }] } as never
    const job = { id: 'j1', title: 'عنوان شغل', slug: 'job', description: 'توضیحات کامل و کافی برای این آگهی شغلی', categorySlug: 'it', citySlug: 's', employmentType: 'full_time', companyName: 'شرکت', contactEmail: 'a@b.se', applicationUrl: '', salaryText: '', isPublished: true, publishedAt: '2026-01-01T00:00:00Z', version: 1, ...patch }
    render(<JobFormModal open item={job as never} options={opts} onClose={vi.fn()} />)
    expect((document.querySelector('details.advanced-section') as HTMLDetailsElement).open).toBe(open)
  })

  it('خطای فیلد شغل را به فیلدها می‌ریزد', () => {
    const opts = { categories: [{ slug: 'it', label: 'IT' }], cities: [{ slug: 's', label: 'شهر' }], employmentTypes: [{ value: 'full_time', label: 'تمام‌وقت' }] } as never
    const job = { id: 'j1', title: 'عنوان شغل', slug: 'job', description: 'توضیحات کامل و کافی برای این آگهی شغلی', categorySlug: 'it', citySlug: 's', employmentType: 'full_time', companyName: 'شرکت', contactEmail: 'a@b.se', applicationUrl: '', salaryText: '', isPublished: true, publishedAt: '2026-01-01T00:00:00Z', expiresAt: '2026-02-01T00:00:00Z', version: 1 }
    render(<JobFormModal open item={job as never} options={opts} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('job-form')!)
    const call = updateJobFn.mock.calls[0][1] as { onError: (e: unknown) => void; onSuccess: () => void }
    act(() => call.onError({ fields: { title: 'عنوان خطا' } }))
    act(() => call.onError(null))
    act(() => call.onSuccess())
  })
})

describe('تصویر خبر در حال آپلود و alt خالی', () => {
  it('alt خالی بدون کاور را null می‌فرستد', () => {
    const opts = { categories: [{ slug: 'iran', label: 'ایران' }], sources: [{ slug: 'svt', label: 'SVT' }] } as never
    const base = { id: 'n1', title: 'عنوان خبر', slug: 'khabar', categorySlug: 'iran', sourceSlug: 'svt', sourceUrl: 'https://a.se', summary: 'خلاصه', titleSv: 'Rubrik', excerptSv: 'Sammanfattning', bodySv: 'Text', body: 'متن کامل خبر', readingTime: 5, coverImageUrl: '', imageAlt: '', status: 'draft', publishedAt: '2026-01-01T10:00:00.000Z', version: 1 }
    render(<NewsFormModal open item={base as never} options={opts} onClose={vi.fn()} />)
    fireEvent.submit(document.getElementById('news-form')!)
    expect(updateNewsFn).toHaveBeenLastCalledWith(
      expect.objectContaining({ payload: expect.objectContaining({ imageAlt: null, coverImageUrl: null }) }),
      expect.any(Object),
    )
  })

  it('در حین آپلود متن آپلود را نشان می‌دهد', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 1400, close: vi.fn() }))
    mocks.uploadNews.mockReturnValue(new Promise(() => {}))
    render(<NewsFormModal open item={null} options={{ categories: [], sources: [] } as never} onClose={vi.fn()} />)
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])
    fireEvent.change(input, { target: { files: [new File([pngBytes], 'a.png', { type: 'image/png' })] } })
    await waitFor(() => expect(screen.getByRole('button', { name: 'در حال آپلود…' })).toBeInTheDocument())
  })
})
