import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// صفحه‌های صف خبر خودکار و کلید ابزارها: خبر منتظر با اطلاعات اصل خبر دیده
// شود، تأیید/رد درست صدا زده شود، و کلید ساخته‌شده فقط یک بار نشان داده شود.

const m = vi.hoisted(() => ({
  useAdminNews: vi.fn(),
  useNewsOptions: vi.fn(),
  useApproveNews: vi.fn(),
  useRejectNews: vi.fn(),
  useIngestClients: vi.fn(),
  useCreateIngestClient: vi.fn(),
  useUpdateIngestClient: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
}))

vi.mock('@/hooks/useAdminNews', () => ({
  useAdminNews: m.useAdminNews,
  useNewsOptions: m.useNewsOptions,
  useApproveNews: m.useApproveNews,
  useRejectNews: m.useRejectNews,
}))
vi.mock('@/hooks/useIngestClients', () => ({
  useIngestClients: m.useIngestClients,
  useCreateIngestClient: m.useCreateIngestClient,
  useUpdateIngestClient: m.useUpdateIngestClient,
}))
vi.mock('@/components/NewsFormModal/NewsFormModal', () => ({
  default: ({ open, item, onClose }: { open: boolean; item: { title: string } | null; onClose: () => void }) =>
    open ? (
      <div role="dialog">
        ویرایش {item?.title}
        <button type="button" onClick={onClose}>
          بستن فرم
        </button>
      </div>
    ) : null,
}))
vi.mock('@/components/StepUpPrompt/StepUpPrompt', () => ({
  default: ({ onVerified }: { onVerified: () => void }) => (
    <button type="button" onClick={onVerified}>
      تأیید هویت
    </button>
  ),
}))

import NewsReviewPage from '@/pages/NewsReviewPage/NewsReviewPage'
import IngestClientsPage from '@/pages/IngestClientsPage/IngestClientsPage'
import AttentionPanel from '@/components/AttentionPanel/AttentionPanel'
import { attentionCountFor } from '@/config/attention'
import type { AttentionCounts } from '@/types'

const pending = {
  id: '11',
  slug: 'news-a',
  title: 'قانون تازهٔ اقامت کاری',
  summary: 'خلاصهٔ خبر',
  categoryLabel: 'مهاجرت',
  sourceLabel: '',
  sourceUrl: 'https://www.svt.se/x',
  coverImageUrl: 'https://media.example/news/a.webp',
  imageAlt: 'تصویر',
  status: 'pending',
  createdAt: '2026-12-16T10:00:00Z',
  updatedAt: '2026-12-16T10:00:00Z',
  publishedAt: null,
  reviewNote: null,
  ingest: {
    clientName: 'ربات خبر',
    externalId: 'svt-1',
    sourceName: 'SVT Nyheter',
    originalLanguage: 'sv',
    originalTitle: 'Nya regler',
    originalPublishedAt: null,
    imageCredit: null,
  },
}

const rejected = {
  ...pending,
  id: '12',
  title: 'خبر ردشده',
  status: 'rejected',
  reviewNote: 'ترجمه ناقص',
  coverImageUrl: null,
  sourceUrl: '',
  summary: '',
  ingest: { ...pending.ingest, originalLanguage: 'xx', originalTitle: null, clientName: null, sourceName: null },
}

function mutation(mutate = vi.fn(), extra = {}) {
  return { mutate, reset: vi.fn(), isPending: false, error: null, ...extra }
}

beforeEach(() => {
  vi.clearAllMocks()
  m.useAdminNews.mockReturnValue({ data: { items: [pending, rejected], total: 2 }, isPending: false, isError: false })
  m.useNewsOptions.mockReturnValue({ data: undefined })
  m.useApproveNews.mockReturnValue(mutation(m.approve))
  m.useRejectNews.mockReturnValue(mutation(m.reject))
  m.useIngestClients.mockReturnValue({
    data: {
      items: [
        {
          id: '1',
          name: 'ربات خبر',
          keyPrefix: 'hvi_abcdef',
          isActive: true,
          autoPublish: false,
          createdAt: '2026-12-16T09:00:00Z',
          lastUsedAt: null,
          revokedAt: null,
          pendingCount: 3,
          totalCount: 9,
        },
        {
          id: '2',
          name: 'ابزار قدیمی',
          keyPrefix: 'hvi_zzzzzz',
          isActive: false,
          autoPublish: true,
          createdAt: '2026-12-01T09:00:00Z',
          lastUsedAt: '2026-12-02T09:00:00Z',
          revokedAt: '2026-12-03T09:00:00Z',
          pendingCount: 0,
          totalCount: 1,
        },
      ],
    },
    isPending: false,
    isError: false,
  })
  m.useCreateIngestClient.mockReturnValue(mutation(m.create))
  m.useUpdateIngestClient.mockReturnValue(mutation(m.update))
})

const renderReview = () => render(<MemoryRouter><NewsReviewPage /></MemoryRouter>)
const renderClients = () => render(<MemoryRouter><IngestClientsPage /></MemoryRouter>)

describe('NewsReviewPage', () => {
  it('خبر منتظر را با منبع، زبان، ابزار و تیتر اصلی نشان می‌دهد', () => {
    renderReview()
    const card = screen.getByText('قانون تازهٔ اقامت کاری').closest('li')!
    expect(within(card).getByText('منبع: SVT Nyheter')).toBeInTheDocument()
    expect(within(card).getByText('زبان اصلی: سوئدی')).toBeInTheDocument()
    expect(within(card).getByText('ابزار: ربات خبر')).toBeInTheDocument()
    expect(within(card).getByText('تیتر اصلی: Nya regler')).toBeInTheDocument()
    expect(within(card).getByRole('img')).toHaveAttribute('src', 'https://media.example/news/a.webp')
    expect(within(card).getByRole('link', { name: /خبر اصلی/ })).toHaveAttribute('href', 'https://www.svt.se/x')

    const old = screen.getByText('خبر ردشده').closest('li')!
    expect(within(old).getByText('دلیل رد: ترجمه ناقص')).toBeInTheDocument()
    expect(within(old).getByText('زبان اصلی: XX')).toBeInTheDocument()
    expect(within(old).queryByRole('button', { name: 'رد' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'کلیدهای ابزار' })).toHaveAttribute('href', '/ingest-clients')
  })

  it('تأیید را صدا می‌زند و ویرایش فرم خبر را باز می‌کند', () => {
    renderReview()
    const card = screen.getByText('قانون تازهٔ اقامت کاری').closest('li')!
    fireEvent.click(within(card).getByRole('button', { name: 'تأیید و انتشار' }))
    expect(m.approve).toHaveBeenCalledWith('11', expect.objectContaining({ onSettled: expect.any(Function) }))
    expect(within(card).getByRole('button', { name: 'در حال انتشار…' })).toBeDisabled()
    act(() => m.approve.mock.calls[0][1].onSettled())

    fireEvent.click(within(card).getByRole('button', { name: 'انتشار + پوش' }))
    expect(m.approve).toHaveBeenCalledWith(
      { id: '11', sendPush: true, pushScope: 'category' },
      expect.objectContaining({ onSettled: expect.any(Function) }),
    )
    act(() => m.approve.mock.calls[1][1].onSettled())

    fireEvent.click(within(card).getByRole('button', { name: 'ویرایش' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('ویرایش قانون تازهٔ اقامت کاری')
    fireEvent.click(screen.getByRole('button', { name: 'بستن فرم' }))
    expect(screen.queryByText(/ویرایش قانون/)).not.toBeInTheDocument()
  })

  it('رد بدون دلیل ممکن نیست و با دلیل ثبت می‌شود', () => {
    renderReview()
    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    const confirm = screen.getByRole('button', { name: 'رد خبر' })
    expect(confirm).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/دلیل رد/), { target: { value: '  خبر تکراری است ' } })
    fireEvent.click(confirm)
    expect(m.reject).toHaveBeenCalledWith(
      { id: '11', reason: 'خبر تکراری است' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    act(() => m.reject.mock.calls[0][1].onSuccess())
    expect(screen.queryByRole('button', { name: 'رد خبر' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'رد' }))
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(screen.queryByRole('button', { name: 'رد خبر' })).not.toBeInTheDocument()
  })

  it('نمای ردشده‌ها، صف خالی، بارگذاری و خطا', () => {
    m.useAdminNews.mockReturnValue({ data: { items: [], total: 0 }, isPending: false, isError: false })
    const { unmount } = renderReview()
    expect(screen.getByText('خبری منتظر بازبینی نیست')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('نمایش'), { target: { value: 'rejected' } })
    expect(m.useAdminNews).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'rejected', offset: 0 }))
    expect(screen.getByText('خبر ردشده‌ای نیست')).toBeInTheDocument()
    unmount()

    m.useAdminNews.mockReturnValue({ data: undefined, isPending: false, isError: true, error: new Error('قطع شد') })
    m.useApproveNews.mockReturnValue(mutation(m.approve, { error: new Error('متن جانشین لازم است') }))
    m.useRejectNews.mockReturnValue(mutation(m.reject, { isPending: true, error: new Error('خطای رد') }))
    const second = renderReview()
    expect(screen.getByText(/دریافت صف ممکن نشد: قطع شد/)).toBeInTheDocument()
    expect(screen.getByText(/تأیید ممکن نشد: متن جانشین لازم است/)).toBeInTheDocument()
    second.unmount()

    m.useAdminNews.mockReturnValue({ data: undefined, isPending: true, isError: false })
    renderReview()
    expect(screen.getByText('در حال دریافت خبرها…')).toBeInTheDocument()
  })
})

describe('NewsReviewPage — داده‌های ناقص', () => {
  it('زبان اصلی خالی را «—» و alt خالی کاور را رشتهٔ خالی نشان می‌دهد', () => {
    const bare = { ...pending, imageAlt: null, ingest: { ...pending.ingest, originalLanguage: null } }
    m.useAdminNews.mockReturnValue({ data: { items: [bare], total: 1 }, isPending: false, isError: false })
    renderReview()
    expect(screen.getByText('زبان اصلی: —')).toBeInTheDocument()
    // تصویر با alt خالی نقش presentation دارد
    expect(document.querySelector('img.review-card__cover')).toHaveAttribute('alt', '')
  })
})

describe('IngestClientsPage', () => {
  it('کلید فعال با انتشار خودکار روشن، دکمهٔ خاموش کردن دارد و patch معکوس می‌فرستد', () => {
    const base = m.useIngestClients()
    m.useIngestClients.mockReturnValue({
      ...base,
      data: { items: [{ ...base.data.items[0], autoPublish: true }] },
    })
    renderClients()
    fireEvent.click(screen.getByRole('button', { name: 'خاموش کردن انتشار خودکار' }))
    expect(m.update).toHaveBeenCalledWith({ id: '1', patch: { autoPublish: false } })
  })

  it('انصراف در پنجرهٔ باطل کردن، بدون فراخوانی update آن را می‌بندد', () => {
    renderClients()
    fireEvent.click(screen.getByRole('button', { name: 'باطل کردن' }))
    expect(screen.getByRole('button', { name: 'باطل کن' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'انصراف' }))
    expect(screen.queryByRole('button', { name: 'باطل کن' })).not.toBeInTheDocument()
    expect(m.update).not.toHaveBeenCalled()
  })

  it('ابزارها را با وضعیت و شمارش نشان می‌دهد و کلید باطل‌شده دکمه ندارد', () => {
    renderClients()
    const active = screen.getByText('ربات خبر').closest('tr')!
    expect(within(active).getByText('hvi_abcdef…')).toBeInTheDocument()
    expect(within(active).getByText('فعال')).toBeInTheDocument()
    expect(within(active).getByText('با بازبینی')).toBeInTheDocument()
    expect(within(active).getByText('۳ منتظر')).toBeInTheDocument()
    expect(within(active).getByText('هنوز استفاده نشده')).toBeInTheDocument()

    const revoked = screen.getByText('ابزار قدیمی').closest('tr')!
    expect(within(revoked).getByText('باطل‌شده')).toBeInTheDocument()
    expect(within(revoked).getByText('خودکار')).toBeInTheDocument()
    expect(within(revoked).queryByRole('button')).not.toBeInTheDocument()
  })

  it('کلید تازه را می‌سازد و فقط یک بار نشان می‌دهد', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    renderClients()
    const submit = screen.getByRole('button', { name: 'ساخت کلید' })
    expect(submit).toBeDisabled()
    fireEvent.change(screen.getByLabelText(/نام ابزار/), { target: { value: ' ربات تازه ' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(submit)
    expect(m.create).toHaveBeenCalledWith(
      { name: 'ربات تازه', autoPublish: true },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    const client = { id: '9', name: 'ربات تازه' }
    act(() => m.create.mock.calls[0][1].onSuccess({ client, key: 'hvi_secret_key_value' }))
    expect(screen.getByText('hvi_secret_key_value')).toBeInTheDocument()
    expect(screen.getByLabelText(/نام ابزار/)).toHaveValue('')

    fireEvent.click(screen.getByRole('button', { name: 'کپی کلید' }))
    expect(writeText).toHaveBeenCalledWith('hvi_secret_key_value')
    expect(await screen.findByRole('button', { name: 'کپی شد' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'بستن' }))
    expect(screen.queryByText('hvi_secret_key_value')).not.toBeInTheDocument()
  })

  it('کپی ناموفق دکمه را «کپی شد» نمی‌کند', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('no')) } })
    renderClients()
    fireEvent.change(screen.getByLabelText(/نام ابزار/), { target: { value: 'ربات' } })
    fireEvent.submit(screen.getByRole('button', { name: 'ساخت کلید' }).closest('form')!)
    act(() => m.create.mock.calls[0][1].onSuccess({ client: { id: '9', name: 'ربات' }, key: 'k' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'کپی کلید' }))
    })
    expect(screen.getByRole('button', { name: 'کپی کلید' })).toBeInTheDocument()
  })

  it('بدون تأیید هویت، فرم تأیید را نشان می‌دهد و بعد دوباره می‌سازد', () => {
    m.useCreateIngestClient.mockReturnValue(
      mutation(m.create, { error: Object.assign(new Error('step'), { code: 'step_up_required' }) }),
    )
    renderClients()
    fireEvent.change(screen.getByLabelText(/نام ابزار/), { target: { value: 'ربات' } })
    fireEvent.click(screen.getByRole('button', { name: 'تأیید هویت' }))
    expect(m.create).toHaveBeenCalledTimes(1)
  })

  it('در خطای step_up هنگام تغییر یا باطل کردن کلید هم فرم تأیید را نشان می‌دهد', () => {
    m.useUpdateIngestClient.mockReturnValue(
      mutation(m.update, { error: Object.assign(new Error('step'), { code: 'step_up_required' }) }),
    )
    renderClients()
    fireEvent.click(screen.getByRole('button', { name: 'روشن کردن انتشار خودکار' }))
    fireEvent.click(screen.getByRole('button', { name: 'تأیید هویت' }))
    expect(m.update).toHaveBeenCalledTimes(2)
  })

  it('خطای فیلد کنار نام و خطای عمومی بالای فرم', () => {
    m.useCreateIngestClient.mockReturnValue(
      mutation(m.create, { error: Object.assign(new Error('bad'), { fields: { name: 'نام کوتاه است' } }) }),
    )
    const { unmount } = renderClients()
    expect(screen.getByText('نام کوتاه است')).toBeInTheDocument()
    unmount()
    m.useCreateIngestClient.mockReturnValue(mutation(m.create, { isPending: true, error: new Error('سرور خطا داد') }))
    renderClients()
    expect(screen.getByText('سرور خطا داد')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'در حال ساخت…' })).toBeDisabled()
  })

  it('انتشار خودکار را عوض می‌کند و کلید را با تأیید باطل می‌کند', () => {
    renderClients()
    fireEvent.click(screen.getByRole('button', { name: 'روشن کردن انتشار خودکار' }))
    expect(m.update).toHaveBeenCalledWith({ id: '1', patch: { autoPublish: true } })

    fireEvent.click(screen.getByRole('button', { name: 'باطل کردن' }))
    fireEvent.click(screen.getByRole('button', { name: 'باطل کن' }))
    expect(m.update).toHaveBeenLastCalledWith(
      { id: '1', patch: { isActive: false } },
      expect.objectContaining({ onSuccess: expect.any(Function), onError: expect.any(Function) }),
    )
    act(() => m.update.mock.calls.at(-1)![1].onError(Object.assign(new Error('step'), { code: 'step_up_required' })))
    act(() => m.update.mock.calls.at(-1)![1].onError(new Error('other')))
    act(() => m.update.mock.calls.at(-1)![1].onSuccess())
  })

  it('فهرست خالی، بارگذاری و خطا', () => {
    m.useIngestClients.mockReturnValue({ data: { items: [] }, isPending: false, isError: false })
    const first = renderClients()
    expect(screen.getByText('هنوز ابزاری ثبت نشده')).toBeInTheDocument()
    first.unmount()
    m.useIngestClients.mockReturnValue({ data: undefined, isPending: false, isError: true, error: new Error('x') })
    const second = renderClients()
    expect(screen.getByText(/دریافت فهرست ممکن نشد/)).toBeInTheDocument()
    second.unmount()
    m.useIngestClients.mockReturnValue({ data: undefined, isPending: true, isError: false })
    renderClients()
    expect(screen.getByText('در حال دریافت ابزارها…')).toBeInTheDocument()
  })
})

describe('شمارش خبرهای خودکار در «منتظر رسیدگی»', () => {
  it('کارت خبر خودکار به صف بازبینی می‌رود؛ پاسخ قدیمی بدون این شمارش صفر حساب می‌شود', () => {
    const counts = { adRequests: 0, listings: 0, contentReports: 0, failedEmails: 0, pendingNews: 4 }
    const first = render(
      <MemoryRouter>
        <AttentionPanel counts={counts} canOpen={() => true} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /خبر خودکار/ })).toHaveAttribute('href', '/news-review')
    expect(attentionCountFor(counts, '/news-review')).toBe(4)
    first.unmount()

    const legacy = { adRequests: 0, listings: 0, contentReports: 0, failedEmails: 0 } as unknown as AttentionCounts
    render(
      <MemoryRouter>
        <AttentionPanel counts={legacy} canOpen={() => true} />
      </MemoryRouter>,
    )
    expect(screen.getByText('همه‌چیز رسیدگی شده است')).toBeInTheDocument()
    expect(attentionCountFor(legacy, '/news-review')).toBe(0)
  })
})
